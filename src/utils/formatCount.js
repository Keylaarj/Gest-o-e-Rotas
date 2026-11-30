/**
 * Formata contagem com pluralização simples.
 * @param {number} count - Valor numérico.
 * @param {string} singular - Forma singular da palavra.
 * @param {string} [plural] - Forma plural (opcional). Se omitido, adiciona "s".
 * @returns {string} Texto formatado, ex.: "1 mensagem" ou "5 mensagens".
 */
export function formatCount(count, singular, plural) {
  const word = count === 1 ? singular : (plural ?? `${singular}s`);
  return `${count} ${word}`;
}
