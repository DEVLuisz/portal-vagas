# 💼 Portal de Vagas

Portal interno onde o RH do Grupo Ravanello publica as vagas que aparecem no carrossel da página de contato do [site do grupo](https://github.com/DEVLuisz/site-ravanello).

O RH cadastra a vaga com a arte, a unidade e o prazo, vê a prévia de como fica no site e publica. Quando o prazo acaba, a vaga **some do site sozinha** e vai pro histórico.

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=flat-square&logo=mysql&logoColor=white)

## Telas

- **Nova vaga:** nome, unidade, descrição, imagem e tempo no site (sem prazo ou com data de encerramento). Mostra o card ao lado e, antes de publicar, a seção inteira do jeito que vai ficar no site.
- **Vagas abertas:** quem criou, quando, e a contagem regressiva até sair do ar. Dá pra editar e excluir.
- **Histórico:** todas as vagas (abertas, expiradas e excluídas) com a linha do tempo de cada uma. O "Usar como modelo" cria uma vaga nova a partir de uma antiga.

## Destaques

- Excluir não apaga de verdade: a vaga sai do site, mas fica no histórico.
- As imagens são convertidas pra **WebP** (até 1600 px) e guardadas no próprio banco.
- Login com hash **scrypt**, cookie assinado e proteção contra CSRF.
- Log por e-mail pro suporte a cada vaga cadastrada (OK ou ERRO com a descrição).
- Os componentes do carrossel são os mesmos do site, então a prévia é idêntica ao que vai pro ar.

## Como rodar

```bash
npm install
npm install --prefix web
cp .env.example .env       # preencha o banco e o SESSION_SECRET
npm run dev                # telas em http://localhost:3100 + API em 3101
```

- Estrutura do banco: `db/schema.sql` (a versão pra MariaDB está em `db/hostinger/`).
- Criar um usuário: `node scripts/criar-usuario.js <login> "<Nome>"`.
- Produção: `npm run build` e depois `npm start` (serve a API e as telas na mesma porta).
- A fonte Frutiger Next é paga e não vem no repositório: veja `web/src/assets/fonts/LEIA-ME.md`.

## Estrutura

```
server/            API (Express 5 + mysql2)
  rotas/auth.js    login, logout, trocar senha
  rotas/vagas.js   unidades, vagas, eventos, imagem
  expiracao.js     marca como expiradas as vagas vencidas (a cada 30 s)
  sessao.js        cookie de login assinado + proteção CSRF
web/               telas (React 18 + Vite + Tailwind)
scripts/           dev (Vite + API juntos), criar usuário, testar conexão
db/                schema do banco
```

---

Feito por [Luís Felipe](https://github.com/DEVLuisz).
