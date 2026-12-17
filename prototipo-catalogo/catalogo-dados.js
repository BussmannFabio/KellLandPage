// Grade confirmada para os modelos já cadastrados no Kellynha App.
export const CATEGORIAS = {
  'feminino-adulto': 'Feminino adulto',
  'feminino-infantil': 'Feminino infantil',
  'masculino-infantil': 'Masculino infantil',
  'masculino-adulto': 'Masculino adulto',
  consulta: 'Mais referências',
};

export const produtos = [
  { ref: '760', nome: 'Tanga Cotton', categoria: 'feminino-adulto', tamanhos: ['P', 'M', 'G'] },
  { ref: '280', nome: 'Calcinha infantil bolinha', categoria: 'feminino-infantil', tamanhos: ['P', 'M', 'G'] },
  { ref: '1000', nome: 'Cueca boxer infantil', categoria: 'masculino-infantil', tamanhos: ['P', 'M', 'G'] },
  { ref: '1110', nome: 'Cueca infantil estampada', categoria: 'masculino-infantil', tamanhos: ['P', 'M', 'G'] },
  { ref: '23', nome: 'Calcinha infantil estampada', categoria: 'feminino-infantil', tamanhos: ['P', 'M', 'G'] },
  { ref: '328', nome: 'Calcinha senhora lisa', categoria: 'feminino-adulto', tamanhos: ['P', 'M', 'G'] },
  { ref: '1010', nome: 'Cueca boxer juvenil', categoria: 'masculino-infantil', tamanhos: ['JV'], foto: 'catalogo-cueca-1010.webp' },
  { ref: '1100', nome: 'Cueca slip lisa', categoria: 'masculino-infantil', tamanhos: [] },
  { ref: '1120', nome: 'Cueca slip com aplicação', categoria: 'masculino-infantil', tamanhos: [] },
  { ref: '1130', nome: 'Cueca slip com elástico aparente', categoria: 'masculino-infantil', tamanhos: [] },
  ...[
    ['230', 'Calcinha franzida'],
    ['290', 'Calcinha com acabamento em renda'],
    ['323', 'Calcinha com aplicação'],
    ['338', 'Calcinha de cintura alta estampada'],
    ['340', 'Calcinha com estampa floral'],
    ['341', 'Calcinha estampada'],
    ['600', 'Calcinha de cintura alta lisa'],
    ['700', 'Tanga lisa'],
    ['730', 'Calcinha lisa'],
    ['740', 'Calcinha estampada com acabamento contrastante'],
    ['770', 'Calcinha lisa preta'],
    ['880', 'Calcinha franzida lisa'],
    ['1310', 'Shortinho liso'],
    ['1410', 'Shortinho estampado'],
    ['1500', 'Calcinha com estampa floral'],
    ['1510', 'Shortinho com elástico aparente'],
  ].map(([ref, nome]) => ({ ref, nome, categoria: 'consulta', tamanhos: [] })),
  { ref: '100', nome: 'Cueca lisa adulto', categoria: 'masculino-adulto', tamanhos: ['P', 'M', 'G'] },
  { ref: '1001', nome: 'Cueca lisa adulto GG', categoria: 'masculino-adulto', tamanhos: ['GG'] },
];

const referenciasFotografadas = new Set([
  '23', '230', '280', '290', '323', '328', '338', '340', '341', '600', '700', '730', '740',
  '760', '770', '880', '1000', '1100', '1110', '1120', '1130', '1310', '1410', '1500', '1510',
]);

export function fotosDoProduto(produto) {
  if (referenciasFotografadas.has(produto.ref)) {
    return [
      ['Frente', `catalogo/${produto.ref}-frente.webp`],
      ['Costas', `catalogo/${produto.ref}-costas.webp`],
      ['Embalagem', `catalogo/${produto.ref}-embalagem.webp`],
    ];
  }
  return produto.foto ? [['Frente', produto.foto]] : [];
}

export function pecasPorEmbalagem(ref) {
  return ref === '1000' || ref === '1010' ? 1 : 3;
}
