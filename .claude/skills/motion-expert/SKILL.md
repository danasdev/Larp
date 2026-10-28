---
name: motion-expert
description: Cria e edita vídeos com motion (reels, anúncios, legendas animadas, overlays sobre gravações, texto cinético na batida, vídeos de produto) usando só ferramentas gratuitas e open source. Escolhe a rota certa (HyperFrames, motion em HTML+seek(t), Remotion, ffmpeg), segue brief, beat map, stills, rascunho e loop de crítica, e faz QA de áudio e frames. Use quando pedirem vídeo, reel, motion graphics, edição com motion, legendas animadas, "tipo Higgsfield mas grátis", ou para reframe 9:16/16:9.
---

# motion-expert

Processo para fazer vídeo com motion sem pagar nada. O motor é código (HTML renderizado frame a frame), não modelo de vídeo por IA: texto, logo e UI saem nítidos e o resultado é reproduzível.

## 0. Regras fixas

- **Tudo grátis (0800).** Higgsfield, ElevenLabs, Cartesia, Suno e afins só entram se o usuário pedir e tiver crédito. Antes de gastar qualquer crédito, diga o custo e espere o OK.
- **Nada inventado na tela.** Número só com fonte e data. Dado ilustrativo leva o rótulo "Exemplo". Não mostrar funcionalidade que o produto não tem.
- **Legenda do post verdadeira.** Não dizer "feito em 10 minutos" ou "sem ferramentas" se não foi.
- **Marca:** para a Entropy, carregue antes a skill `entropy-insta:marca-entropy`. Para a LARP, use a identidade amarela e pergunte o hex se não estiver no projeto.
- **Texto na tela:** nada de hex solto, emoji ou lorem ipsum. Uma cor de destaque só.

## 1. Escolha da rota

| O que o usuário quer | Rota | Ferramenta |
|---|---|---|
| Motion **dentro de gravação** (legendas animadas, overlays, lower thirds, cortes) | A | HyperFrames: skills `/hyperframes`, `/hyperframes-cli`, `/media-use`, `captions-overlay` |
| Motion graphics puro, texto cinético na batida, anúncio estilo SaaS launch | B | `motion-design-seek` (HTML + `seek(t)` + Playwright + ffmpeg) |
| Biblioteca de templates com dados (React) | C | Remotion + skills oficiais. **Licença:** grátis para indivíduos e times pequenos, empresa acima do limite precisa de licença. Confirmar antes de usar na Entropy |
| Simulação, partículas, 3D, fly-through | D | `web-sims` (do claude-motion) |
| Edição multitrilha controlada por IA (corte, cor, legenda Whisper) | E | SynthCut (MCP, app desktop, instalador não assinado) |
| Clipe de IA / b-roll gerado | F | Primeiro stock grátis (Pexels, Mixkit) ou desenho em código. Só então Higgsfield CLI (pago) ou Wan 2.2 / LTX local (exige GPU com 24 GB de VRAM) |
| Só converter formato, cortar, juntar, extrair áudio | G | ffmpeg direto |

Padrão quando o pedido é ambíguo: se há vídeo gravado, rota A; se não há, rota B. Diga qual rota escolheu e por quê, em uma linha.

No chat do Claude.ai (sem sistema de arquivos local), o conector HyperFrames cria projeto hospedado na conta HeyGen com render na nuvem. Isso não é o mesmo que a skill local: o resultado fica na conta HeyGen, não em arquivos seus. Verifique o plano da conta antes de prometer que é grátis.

## 2. Processo (sempre nesta ordem)

1. **Entradas.** Formato (9:16, 1:1, 16:9, 4:5), duração, objetivo, canal, tom, referência de estilo nomeada ("Linear launch", "Apple bumper"; nunca "moderno e premium"), música sim/não, locução sim/não. Se faltar, escolha padrões e diga quais.
2. **Fatos.** `facts.md` com cada número, fonte e data. Sem facts.md, sem número na tela.
3. **Referência.** Se houver vídeo de referência: um frame a cada 0,5 s com ffmpeg, depois `style_guide.md` (paleta, tipografia, duração de plano, transição, câmera) e `shotlist.md`. Pegue a gramática, nunca o conteúdo ou logos.
4. **Beat map.** BPM, uma cena por batida, o "drop" da música no momento visual principal. Nada parado por mais de 1 s.
5. **Brief e storyboard.** Entregue 6 beats, lista de camadas e plano de som, e **pare para o OK** antes de codar.
6. **4 stills.** Renderize 4 frames-chave, olhe-os, corrija. Só depois o vídeo.
7. **Rascunho** em baixa resolução (julga ritmo, não nitidez).
8. **Loop de crítica** (seção 4) até todas as notas serem 8 ou mais.
9. **Render final + áudio** (seção 5).
10. **QA** com `scripts/qa.sh` e entrega com o caminho do arquivo e uma legenda verdadeira.

## 3. Regras de motion (anti "cara de IA")

- **Uma coisa se move por vez**, salvo quando um controle dirige uma transformação contínua.
- Um sistema visual do começo ao fim: transformações, não cortes soltos. Quem sai define como o próximo entra (mesma direção de movimento).
- Molas, não bounce: amortecimento (damping ratio) 0,72 ou mais, overshoot mínimo. Presets (rigidez/amortecimento): UI ágil 320/30, contêineres e câmera 170/26, tipografia pesada e logos 120/24.
- Saída mais rápida que entrada. Nada linear. Nenhum frame congelado, exceto o hold final.
- Banidos: gradiente arco-íris, partículas gratuitas, chrome brilhante, flips 3D sem motivo.
- Tipografia legível em celular. Para 9:16, texto dentro da área central segura.
- Determinismo: sem `Math.random()` nem `Date.now()`; use PRNG com semente. Renderizar o mesmo segundo duas vezes tem que dar o mesmo frame.
- Escreva as cenas contra uma função de layout e renderize todos os formatos a partir da mesma timeline, reenquadrando texto e UI por formato. Nunca recortar.
- Render do motor `seek(t)`: tudo é função do tempo, sem transições CSS, sem timers; esperar 2 `requestAnimationFrame` depois de cada `seek` antes da captura.

## 4. Loop de crítica (o modelo olha os próprios frames)

Não declare um vídeo pronto sem ter olhado os contact sheets do render atual.

1. `scripts/qa.sh <video.mp4>` gera `contact.png`, `phone.png` e `frame0.png`.
2. Abra as imagens e dê nota de 1 a 10 em: gancho nos 2 primeiros segundos, legibilidade a 360 px, qualidade de movimento, variedade (algo novo a cada 2 a 4 s), composição, precisão de marca e dados, sincronia com o som.
3. Liste os 3 piores problemas com timestamp (texto sobreposto em troca de cena, movimento linear, rótulo de canto, título centrado sobre gradiente, texto borrado por escala, batida morta, emenda de loop).
4. Corrija, re-renderize só os segundos afetados, dê nota de novo. Não mexa em plano nota 9 ou mais.
5. Relate o que checou, o que corrigiu e qual imagem prova. Não alegue correção que você não re-renderizou e olhou.

## 5. Áudio e entrega

- **Música:** Mixkit (uso comercial gratuito) ou nenhuma. Ache o drop por energia por compasso, nunca confie na grade automática.
- **SFX:** Mixkit ou sintetizados em código (clique = seno curto decrescente, pop = seno subindo, whoosh = ruído janelado). Posicione cada efeito no pico medido, ganho baixo.
- **Locução:** TTS local (`hyperframes tts`) ou o usuário grava. Música abaixa cerca de 9 dB sob a voz.
- **Loudness:** -14 LUFS integrado, true peak de -1 dBTP ou menos. O `qa.sh` mede.
- **Encode final:** H.264 (libx264, crf 16-18), `yuv420p`, BT.709 faixa TV, AAC 256k, `+faststart`.
- **Rápido nos renders longos:** filmes acima de 25 s em partes paralelas; subframes só onde há movimento rápido; nunca borrar através de um corte seco.

## 6. Rotas, comandos essenciais

**A, HyperFrames** (Node 22+, ffmpeg):
`npx hyperframes init <pasta>` · `lint` · `check --json` · `snapshot` (ver frames) · `preview` · `render --quality looks --output out.mp4` (`draft` para iterar, `delivery` para o final) · `transcribe` e `tts` e `beats` (via `/media-use`) · `timeline` para mexer em cortes.

**B, motion-design-seek:** brief, beat map, stills, `window.seek(t)` em um HTML, `render.py` com `probe`, `draft`, `full`, `pops`, `loop`. Detalhes completos na skill `motion-design-seek`; ela foi escrita para outro estúdio, então ignore caminhos e regras de marca específicos dela.

**C, Remotion:** `npx remotion render <Id> out/x.mp4 --scale=0.5` para rascunho. Skill `motion-design-remotion` traz as regras de gosto com números; `review-loop` e `sound-design` complementam.

**G, ffmpeg:** reframe sem IA: `-vf "crop=ih*9/16:ih,scale=1080:1920"` corta ao centro; para reenquadrar de verdade, refaça a cena pelo layout em vez de cortar.

## 7. Quando algo está feio

| Sintoma | Causa e conserto |
|---|---|
| Parece com todos os outros "vídeos de IA" | Faltou brief, facts e referência nomeada |
| Texto borrado ou logo lavado | Passou por modelo de pixel: voltar para código e SVG real |
| Trava na exportação | Timer ou transição CSS: usar só `seek(t)` |
| Loop dá um pulo | Posição bate, velocidade não: conferir a emenda em posição e velocidade |
| Barato e saltitante | Easing de bounce: trocar por mola |
| WebGL sai preto | Chromium headless sem GPU: usar flags SwiftShader/ANGLE |
| Custo de tokens explode | Esforço máximo em ajuste pequeno: usar esforço médio nos patches |

## 8. Limites conhecidos

- Os pacotes npm e pip podem estar bloqueados no ambiente em nuvem do Claude; nesse caso rode `scripts/setup.sh` na sua máquina (macOS ou Linux) e renderize lá.
- Esta skill orquestra ferramentas de terceiros que mudam rápido (HyperFrames, claude-motion-design, claude-motion). Se um comando falhar, rode `--help` e a skill da própria ferramenta antes de insistir.
- Modelos de vídeo abertos (Wan 2.2, LTX-2.3) só valem com GPU forte; sem ela, fique em código e stock.
