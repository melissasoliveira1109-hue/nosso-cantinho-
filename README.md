# Nosso Cantinho

Aplicação de videochamada em salas usando LiveKit.

## Estrutura
- `public/index.html`: interface e cliente de vídeo/áudio.
- `server.js`: servidor Express que emite tokens de acesso.
- `package.json`: dependências e comando de inicialização.

## Configuração
Configure no ambiente de hospedagem:
- `LIVEKIT_URL`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`

Depois execute `npm install` e `npm start`.

O navegador solicitará permissão para câmera e microfone. Para produção, use um código de sala longo e privado.
