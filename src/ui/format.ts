import type { LanguageCode, RejectReason } from '../core/types';

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

export function formatTime(ms: number | null): string {
  if (ms === null || ms === undefined) return 'NO LIMIT';
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes <= 0) return `${seconds}s`;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function parrotLine(word: string, roll: number = Math.random()): string {
  const upper = word.toUpperCase();
  return roll < 0.5 ? `try ${upper}` : `squawk ${upper} squawk`;
}

export function parrotStupidLine(word: string): string {
  return `try ${word.toUpperCase()} (stupid cracker)`;
}

export function roman(value: number): string {
  const numerals: Array<[number, string]> = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let n = Math.max(1, Math.min(10, value));
  let out = '';
  for (const [amount, symbol] of numerals) {
    while (n >= amount) {
      out += symbol;
      n -= amount;
    }
  }
  return out;
}

export function reasonText(
  reason: RejectReason | string,
  language: LanguageCode = 'en',
  wordLength = 5,
): string {
  const spanish = language === 'es';
  const portuguese = language === 'pt';
  const dutch = language === 'nl';
  const german = language === 'de';
  const french = language === 'fr';
  const italian = language === 'it';
  const six = wordLength === 6;
  switch (reason) {
    case 'wrongLength':
      if (italian) return `Le parole devono avere ${six ? 'sei' : 'cinque'} lettere.`;
      if (french) return `Les mots doivent avoir ${six ? 'six' : 'cinq'} lettres.`;
      if (german) return `Wörter müssen ${six ? 'sechs' : 'fünf'} Buchstaben haben.`;
      if (dutch) return `Woorden moeten ${six ? 'zes' : 'vijf'} letters hebben.`;
      if (portuguese) return `As palavras devem ter ${six ? 'seis' : 'cinco'} letras.`;
      if (spanish) return `Las palabras deben tener ${six ? 'seis' : 'cinco'} letras.`;
      return `Guesses must be ${six ? 'six' : 'five'} letters.`;
    case 'notAWord':
      if (italian) return 'Questa parola non è nel dizionario.';
      if (french) return 'Ce mot n\'est pas dans le dictionnaire.';
      if (german) return 'Dieses Wort steht nicht im Wörterbuch.';
      if (dutch) return 'Dat woord staat niet in het woordenboek.';
      if (portuguese) return 'Essa palavra não está no dicionário.';
      return spanish
        ? 'Esa palabra no está en el diccionario.'
        : 'That word is not in the dictionary.';
    case 'blacklisted':
      if (italian) return 'Questa parola è nella tua lista nera.';
      if (french) return 'Ce mot est sur ta liste noire.';
      if (german) return 'Dieses Wort steht auf deiner schwarzen Liste.';
      if (dutch) return 'Dat woord staat op je zwarte lijst.';
      if (portuguese) return 'Essa palavra está na sua lista negra.';
      return spanish ? 'Esa palabra está en tu lista negra.' : 'That word is on your blacklist.';
    case 'purgedLetter':
      if (italian) return 'Questa parola contiene una lettera epurata.';
      if (french) return 'Ce mot contient une lettre purgée.';
      if (german) return 'Dieses Wort enthält einen gelöschten Buchstaben.';
      if (dutch) return 'Dat woord bevat een gewiste letter.';
      if (portuguese) return 'Essa palavra contém uma letra purgada.';
      return spanish
        ? 'Esa palabra contiene una letra purgada.'
        : 'That word contains a purged letter.';
    case 'wrongPhase':
      if (italian) return 'Ora non puoi indovinare.';
      if (french) return 'Tu ne peux pas deviner maintenant.';
      if (german) return 'Du kannst jetzt nicht raten.';
      if (dutch) return 'Je kunt nu niet raden.';
      if (portuguese) return 'Você não pode adivinhar agora.';
      return spanish ? 'No puedes adivinar ahora mismo.' : 'You cannot guess right now.';
    default:
      if (typeof reason === 'string') return reason;
      if (italian) return 'Non ha funzionato.';
      if (french) return 'Ça n\'a pas marché.';
      if (german) return 'Das hat nicht funktioniert.';
      if (dutch) return 'Dat werkte niet.';
      if (portuguese) return 'Isso não funcionou.';
      return spanish ? 'Eso no funcionó.' : 'That did not work.';
  }
}

