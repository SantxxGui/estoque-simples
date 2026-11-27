/**
 * Casos de uso que alteram o estoque. Toda regra que mexe em saldo passa por aqui.
 */
import { ErroApi } from './auth';
import { novoId, transacao } from './db';
import { proximoSku } from './estoque';
import { arred } from './format';
import type { Movimentacao, Produto, UsuarioPublico } from './types';
import type { z } from 'zod';
import type { esquemaMovimentacao, esquemaNovoProduto, esquemaProduto } from './validacao';

type DadosMov = z.infer<typeof esquemaMovimentacao>;

export function registrarMovimentacao(dados: DadosMov, usuario: UsuarioPublico) {
  return transacao((banco) => {
    const p = banco.produtos.find((x) => x.id === dados.produtoId);
    if (!p) throw new ErroApi(404, 'Produto não encontrado.');
    let delta: number;
    let quantidade: number;
    if (dados.tipo === 'ajuste') {
      delta = arred(dados.novoSaldo - p.quantidade);
      quantidade = Math.abs(delta);
      if (delta === 0) throw new ErroApi(422, 'O saldo já é esse. Nada para ajustar.');
    } else {
      quantidade = dados.quantidade;
      if (dados.tipo === 'saida' && quantidade > p.quantidade) {
        throw new ErroApi(422, `Saldo insuficiente: há ${p.quantidade} ${p.unidade} de ${p.nome} em estoque.`);
      }
      delta = dados.tipo === 'saida' ? -quantidade : quantidade;
    }
    const agora = Date.now();
    p.quantidade = arred(p.quantidade + delta);
    p.atualizadoEm = agora;
    const mov: Movimentacao = {
      id: novoId('m'),
      produtoId: p.id,
      produtoNome: p.nome,
      unidade: p.unidade,
      tipo: dados.tipo,
      quantidade,
      delta,
      saldo: p.quantidade,
      usuarioId: usuario.id,
      usuarioNome: usuario.nome,
      observacao: dados.observacao ?? '',
      data: agora,
    };
    banco.movimentacoes.push(mov);
    const alertaReposicao = p.minimo > 0 && p.quantidade <= p.minimo;
    return { movimentacao: mov, produto: { ...p }, alertaReposicao };
  });
}

/**
 * Fluxo do diagrama de atividades "Registrar movimentação":
 * valida quantidade → se for saída, confere o saldo → grava histórico e saldo
 * juntos (fork/join) numa única transação → se o banco falhar, nada é gravado
 * (rollback) → se o saldo ficar no mínimo ou abaixo, gera o alerta de reposição.
 */
/** Desfaz uma movimentação: só a mais recente do produto, feita por quem desfaz (ou admin). */
export function desfazerMovimentacao(id: string, usuario: UsuarioPublico) {
  return transacao((banco) => {
    const m = banco.movimentacoes.find((x) => x.id === id);
    if (!m) throw new ErroApi(404, 'Movimentação não encontrada.');
    if (m.usuarioId !== usuario.id && usuario.papel !== 'admin') throw new ErroApi(403, 'Só quem registrou pode desfazer.');
    const ultima = banco.movimentacoes.filter((x) => x.produtoId === m.produtoId).sort((a, b) => b.data - a.data)[0];
    if (ultima?.id !== m.id) throw new ErroApi(409, 'Já houve outra movimentação deste item depois. Use um ajuste.');
    const p = banco.produtos.find((x) => x.id === m.produtoId);
    if (p) {
      p.quantidade = arred(p.quantidade - m.delta);
      p.atualizadoEm = Date.now();
    }
    banco.movimentacoes = banco.movimentacoes.filter((x) => x.id !== id);
    return { produto: p ? { ...p } : null };
  });
}

function validarSku(sku: string, produtos: Produto[], ignorarId?: string) {
  if (produtos.some((p) => p.sku.toUpperCase() === sku.toUpperCase() && p.id !== ignorarId)) {
    throw new ErroApi(409, `Já existe um produto com o código ${sku}.`);
  }
}

export function criarProduto(dados: z.infer<typeof esquemaNovoProduto>, usuario: UsuarioPublico) {
  return transacao((banco) => {
    const sku = (dados.sku || proximoSku(dados.categoria, banco.produtos)).toUpperCase();
    validarSku(sku, banco.produtos);
    const agora = Date.now();
    const p: Produto = {
      id: novoId('p'),
      nome: dados.nome,
      sku,
      categoria: dados.categoria,
      unidade: dados.unidade,
      quantidade: dados.quantidadeInicial,
      minimo: dados.minimo,
      custo: dados.custo,
      localizacao: dados.localizacao,
      fornecedor: dados.fornecedor,
      observacoes: dados.observacoes,
      criadoEm: agora,
      atualizadoEm: agora,
    };
    banco.produtos.push(p);
    if (!banco.config.categorias.includes(p.categoria)) banco.config.categorias.push(p.categoria);
    if (p.quantidade > 0) {
      banco.movimentacoes.push({
        id: novoId('m'), produtoId: p.id, produtoNome: p.nome, unidade: p.unidade, tipo: 'entrada',
        quantidade: p.quantidade, delta: p.quantidade, saldo: p.quantidade,
        usuarioId: usuario.id, usuarioNome: usuario.nome, observacao: 'Saldo inicial', data: agora,
      });
    }
    return p;
  });
}

export function editarProduto(id: string, dados: z.infer<typeof esquemaProduto>) {
  return transacao((banco) => {
    const p = banco.produtos.find((x) => x.id === id);
    if (!p) throw new ErroApi(404, 'Produto não encontrado.');
    const sku = (dados.sku || p.sku).toUpperCase();
    validarSku(sku, banco.produtos, id);
    Object.assign(p, { ...dados, sku, atualizadoEm: Date.now() });
    if (!banco.config.categorias.includes(p.categoria)) banco.config.categorias.push(p.categoria);
    return { ...p };
  });
}

export function excluirProduto(id: string) {
  return transacao((banco) => {
    const antes = banco.produtos.length;
    banco.produtos = banco.produtos.filter((x) => x.id !== id);
    if (banco.produtos.length === antes) throw new ErroApi(404, 'Produto não encontrado.');
    // O histórico de movimentações é mantido para auditoria.
    return { ok: true };
  });
}
