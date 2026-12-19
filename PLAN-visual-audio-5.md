# PLAN visual-audio 5 — pass final de vida (3 fases)

User reafirmou 5x = green light. Gaps remanescentes vs. referência:
arquibancada estática demais, céu do morro sem elemento icônico,
ambição do sambodromo sem pulso rítmico.

## Visual (sprites.js)
- sambodromo (branch animado): fileiras de público "pulando" sobre a
  arquibancada — 3 linhas (y=152/168/184), ponto a cada 9px, só desenha
  quando sin(t*4 + px*0.13 + row) > 0.55; cor seed por linha; ~50 rects.
- morro (branch animado): teleférico do Cantagalo — 2 cabos (linha 1px
  rgba(16,20,30,0.5)) de (0,96) a (VIEW_W,78) e paralelo +7y invertido;
  3 cabines por cabo, u = ((t*12 + k*170) % (W+40)) - 20, y interpolada
  na reta do cabo; cabine = viga 1x3 + caixa 6x5 #e84a2a/#ffd23f alternada.

## Áudio (audio.js)
- armAmbLife sambodromo: além do swell, 4 thumps de surdo (sine 75->45Hz,
  dur 0.16, peak 0.026, espaçados 0.35s) no mesmo disparo — pulso de
  bateria de samba na ambiência; mesmo guard `amb` + try/catch.

## Verificação
- node --check; scp; verify-visual ERRORS none; probe-perf 60fps (as duas
  animações novas são rects/linhas); probe-audio ok; shots fase2/fase3.
- Commit único.