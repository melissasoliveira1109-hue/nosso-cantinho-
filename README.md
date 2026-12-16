# Nosso Cantinho

Aplicação de videochamada em salas privadas para duas pessoas, usando WebRTC para transmitir áudio e vídeo diretamente entre os navegadores e WebSocket para sinalização.

## Estrutura
- `public/index.html`: interface e cliente WebRTC.
- `server.js`: servidor Express e sinalização WebSocket.
- `package.json`: dependências e comando de inicialização.

## Executar
```bash
npm install
npm start
```

O navegador solicitará permissão para câmera e microfone. A aplicação usa HTTPS no site publicado e WebSocket seguro (WSS) para sinalização.

## Observações de conectividade
- O áudio e o vídeo tentam usar conexão direta entre os dois aparelhos.
- O servidor de sinalização troca ofertas, respostas e candidatos ICE; ele não retransmite o áudio ou o vídeo.
- A configuração inicial usa servidores STUN públicos. Algumas combinações de redes, operadoras ou roteadores podem exigir um servidor TURN para completar a chamada. TURN pode ter custos próprios.
- O servidor limita cada sala a duas conexões simultâneas.
