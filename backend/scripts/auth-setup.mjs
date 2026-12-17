// Génère les variables d'auth du backend : `npm run auth:setup`, puis copier les lignes affichées dans .env.
// Le mot de passe est lu au clavier (masqué), jamais passé en argument : il finirait dans l'historique du shell.
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { PasswordHasher } from '@nestjs/authentication';

const MIN_LENGTH = 12;

// Au clavier, readline renvoie chaque touche vers `output` : on la coupe pendant la saisie du mot de passe
let muted = false;
const output = new Writable({
  write(chunk, _encoding, callback) {
    if (!muted) process.stdout.write(chunk);
    callback();
  },
});
const rl = createInterface({
  input: process.stdin,
  output,
  terminal: Boolean(process.stdin.isTTY),
});
// Un itérateur de lignes plutôt que rl.question() : il garde aussi les lignes reçues d'avance (entrée par pipe)
const lines = rl[Symbol.asyncIterator]();

async function ask(prompt, { hidden = false } = {}) {
  process.stdout.write(prompt);
  muted = hidden;
  const { value, done } = await lines.next();
  muted = false;
  if (hidden) process.stdout.write('\n');
  if (done) {
    console.error('\nSaisie interrompue.');
    process.exit(1);
  }
  return value;
}
const askHidden = (prompt) => ask(prompt, { hidden: true });

const username = (await ask("Nom d'utilisateur [admin] : ")).trim() || 'admin';
const password = await askHidden('Mot de passe : ');
if (password.length < MIN_LENGTH) {
  console.error(
    `Le mot de passe doit faire au moins ${MIN_LENGTH} caractères.`,
  );
  process.exit(1);
}
if ((await askHidden('Confirmation : ')) !== password) {
  console.error('Les deux mots de passe diffèrent.');
  process.exit(1);
}
rl.close();

const hash = await new PasswordHasher().hash(password);
const secret = randomBytes(48).toString('base64url');

// Guillemets simples : le hash contient des « $ »
console.log(`
À copier dans backend/.env :

AUTH_USERNAME='${username}'
AUTH_PASSWORD_HASH='${hash}'
AUTH_JWT_SECRET='${secret}'
`);
