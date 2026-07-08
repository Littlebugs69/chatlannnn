# Chat LAN GitHub

Chat simples feito para rodar direto no GitHub Pages, sem Node.js, sem porta 3000 e sem Firebase.

## Como publicar no GitHub Pages

1. Crie um repositório no GitHub, por exemplo: `chatlan`.
2. Envie estes arquivos para a raiz do repositório:
   - `index.html`
   - `style.css`
   - `app.js`
   - `README.md`
3. No GitHub, entre em:
   - `Settings`
   - `Pages`
4. Configure:
   - Source: `Deploy from a branch`
   - Branch: `main`
   - Folder: `/root`
5. Acesse o link gerado pelo GitHub Pages.

## Como usar

1. Abra o site publicado no GitHub Pages.
2. Digite seu nome.
3. Digite o nome da sala, por exemplo: `amigos`.
4. Digite uma senha da sala, por exemplo: `1234`.
5. Seu amigo deve usar o mesmo link, o mesmo nome da sala e a mesma senha.

## Observação importante

Esta versão usa o broker público `ntfy.sh` para trocar mensagens em tempo real.

Isso permite funcionar direto no GitHub Pages sem backend próprio, mas não é indicado para informações sensíveis, privadas ou corporativas.

Use apenas para conversa simples/testes.
