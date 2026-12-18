import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import test from 'node:test';
import { fotosDoProduto, produtos } from '../catalogo-dados.js';
import { formatarQuantidade, itensValidos, montarMensagem } from '../catalogo.js';

const manga = pecas => ({ ref: '760', tamanho: 'M', pecas });
const boxer = pecas => ({ ref: '1000', tamanho: 'G', pecas });

test('exige 60 peças por referência e tamanho, depois soma de 12 em 12', () => {
  for (const pecas of [-12, 0, 12, 48, 59, 61, 63, 60.5]) {
    assert.deepEqual(itensValidos([manga(pecas)]), []);
  }
  for (const pecas of [60, 72, 84, 120]) {
    assert.deepEqual(itensValidos([manga(pecas)]), [manga(pecas)]);
  }
  assert.equal(montarMensagem([manga(60), { ...manga(12), tamanho: 'P' }]), null);
  assert.equal(montarMensagem([manga(24), { ...manga(36), tamanho: 'P' }]), null);
  assert.deepEqual(itensValidos([{ ref: '100', tamanho: 'P', pecas: 60 }]), []);
});

test('monta a mensagem mista com dados do cliente e embalagens', () => {
  const mensagem = montarMensagem([manga(60), boxer(72)], {
    nome: 'Ana Silva',
    cnpj: '12.345.678/0001-90',
    telefone: '(12) 99999-0000',
    destino: 'Rua das Flores, 18, apto. 101, Jardim das Flores, Guaratinguetá/SP, CEP 12500-000',
  });
  assert.match(mensagem, /Nome: Ana Silva/);
  assert.match(mensagem, /CNPJ: 12\.345\.678\/0001-90/);
  assert.match(mensagem, /Telefone: \(12\) 99999-0000/);
  assert.match(mensagem, /Endereço: Rua das Flores.*12500-000/);
  assert.match(mensagem, /760.*5 dúzias \(60 peças\).*20 embalagens de 3/);
  assert.match(mensagem, /1000.*6 dúzias \(72 peças\).*72 embalagens individuais/);
  assert.match(mensagem, /Total: 11 dúzias \(132 peças\) · 92 embalagens/);
  assert.match(montarMensagem([{ ref: '1010', tamanho: 'JV', pecas: 60 }]), /60 embalagens individuais/);
  assert.equal(formatarQuantidade(61), '61 peças');
});

test('as fotos anunciadas existem e as referências sem foto ficam identificadas', async () => {
  const pendentes = [];
  for (const produto of produtos) {
    const fotos = fotosDoProduto(produto);
    if (!fotos.length) pendentes.push(produto.ref);
    for (const [, arquivo] of fotos) {
      await access(new URL(`../assets/${arquivo}`, import.meta.url));
    }
  }
  assert.deepEqual(pendentes, ['100', '1001']);
});

test('organiza a mensagem pela linha, referência numérica e ordem da grade', () => {
  const mensagem = montarMensagem([
    boxer(60),
    { ref: '23', tamanho: 'G', pecas: 60 },
    manga(60),
    { ref: '328', tamanho: 'P', pecas: 60 },
    { ref: '23', tamanho: 'P', pecas: 60 },
    { ref: '280', tamanho: 'P', pecas: 60 },
  ]);
  assert.deepEqual(
    [...mensagem.matchAll(/Ref\. (\d+) — .*? — ([^—]+) — Tam\. (\w+)/g)].map(([, ref, linha, tamanho]) => [ref, linha, tamanho]),
    [
      ['328', 'Feminino adulto', 'P'],
      ['760', 'Feminino adulto', 'M'],
      ['23', 'Feminino infantil', 'P'],
      ['23', 'Feminino infantil', 'G'],
      ['280', 'Feminino infantil', 'P'],
      ['1000', 'Masculino infantil', 'G'],
    ],
  );
});

test('inclui as novas referências fotografadas na linha do catálogo do Drive', () => {
  const novasReferencias = {
    'feminino-adulto': ['329', '330', '337', '339', '530', '765', '780', '795'],
    'feminino-infantil': ['285', '295', '320', '745', '750'],
    'masculino-infantil': ['1111', '1801', '1913'],
  };
  assert.equal(new Set(produtos.map(produto => produto.ref)).size, produtos.length);
  for (const [categoria, referencias] of Object.entries(novasReferencias)) {
    for (const ref of referencias) {
      const produto = produtos.find(item => item.ref === ref);
      assert.equal(produto?.categoria, categoria, ref);
      assert.ok(fotosDoProduto(produto).length, ref);
    }
  }
});

test('expõe a grade conferida no Kellynha App também para os produtos que estavam sob consulta', () => {
  assert.equal(produtos.filter(produto => fotosDoProduto(produto).length && produto.tamanhos.length > 0).length, 42);
  const grade = Object.fromEntries(produtos.map(produto => [produto.ref, produto.tamanhos]));
  assert.deepEqual(grade['295'], ['14']);
  assert.deepEqual(grade['330'], ['EG']);
  assert.deepEqual(grade['795'], ['EXG']);
  assert.deepEqual(grade['700'], ['P', 'M', 'G', 'GG']);
});

test('preserva seleções juvenis salvas antes da correção da grade', () => {
  for (const ref of ['1111', '1913']) {
    const antigo = { ref, tamanho: 'Único', pecas: 60 };
    assert.deepEqual(itensValidos([antigo]), [{ ...antigo, tamanho: 'JV' }]);
    assert.match(montarMensagem([antigo]), /Tam\. JV/);
  }
});
