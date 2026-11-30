export const onlyDigits = (val) => String(val ?? '').replace(/\D/g, '');

export const formatCnpj = (value) => {
  const d = onlyDigits(value).slice(0, 14);
  if (d.length > 12) {
    return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
  }
  if (d.length > 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`;
  if (d.length > 5) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
  if (d.length > 2) return `${d.slice(0, 2)}.${d.slice(2)}`;
  return d;
};

/**
 * Validação matemática dos dígitos verificadores do CNPJ (algoritmo da Receita Federal)
 */
export function isValidCnpjMath(rawCnpj) {
  const cnpj = onlyDigits(rawCnpj);
  if (cnpj.length !== 14) return false;

  // Rejeita sequências de dígitos idênticos conhecidas (00000000000000, 11111111111111, etc.)
  if (/^(\d)\1{13}$/.test(cnpj)) return false;

  // Primeiro dígito verificador
  let length = cnpj.length - 2;
  let numbers = cnpj.substring(0, length);
  const digits = cnpj.substring(length);
  let sum = 0;
  let pos = length - 7;

  for (let i = length; i >= 1; i--) {
    sum += Number(numbers.charAt(length - i)) * pos--;
    if (pos < 2) pos = 9;
  }

  let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  if (result !== Number(digits.charAt(0))) return false;

  // Segundo dígito verificador
  length = length + 1;
  numbers = cnpj.substring(0, length);
  sum = 0;
  pos = length - 7;

  for (let i = length; i >= 1; i--) {
    sum += Number(numbers.charAt(length - i)) * pos--;
    if (pos < 2) pos = 9;
  }

  result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  if (result !== Number(digits.charAt(1))) return false;

  return true;
}

/**
 * Valida o CNPJ matematicamente e, opcionalmente, consulta a existência na BrasilAPI.
 * Possui fallback seguro caso a API pública esteja offline, sem rede ou com rate-limit.
 */
export async function validateCnpj(rawCnpj, { checkBrasilApi = true } = {}) {
  const cnpj = onlyDigits(rawCnpj);

  if (cnpj.length !== 14) {
    return { valid: false, error: 'O CNPJ deve conter exatamente 14 dígitos.' };
  }

  if (!isValidCnpjMath(cnpj)) {
    return { valid: false, error: 'CNPJ inválido (dígitos verificadores incorretos).' };
  }

  if (!checkBrasilApi) {
    return { valid: true, cnpj };
  }

  // Consulta pública na BrasilAPI para verificar existência do registro
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500); // 3.5s timeout

    const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`, {
      signal: controller.signal
    });
    clearTimeout(timeout);

    if (response.status === 404) {
      return {
        valid: false,
        error: 'CNPJ não encontrado na base de dados da Receita Federal (BrasilAPI).'
      };
    }

    if (response.ok) {
      const data = await response.json();
      return {
        valid: true,
        cnpj,
        razaoSocial: data.razao_social || data.nome_fantasia || null
      };
    }

    // Se o serviço retornou outro status (500, 429 rate limit), fallback para aprovação matemática
    return { valid: true, cnpj, warning: 'Serviço da Receita Federal indisponível no momento; validação matemática aceita.' };
  } catch {
    // Fallback seguro em caso de indisponibilidade de rede ou timeout
    return { valid: true, cnpj, warning: 'Não foi possível consultar a BrasilAPI; validação matemática realizada.' };
  }
}
