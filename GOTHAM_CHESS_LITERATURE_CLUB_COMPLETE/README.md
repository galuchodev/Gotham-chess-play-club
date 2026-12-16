# Gotham Chess Play Club

Uma visual novel original sobre xadrez, amizade e mistério, feita para rodar localmente no navegador.

## Abrir o jogo

1. Extraia o ZIP inteiro para uma pasta.
2. Abra a pasta que você extraiu e dê dois cliques em `start-game.bat`. Ele abre o jogo no navegador padrão.
3. Mantenha juntos o `index.html`, o `game.js`, o `styles.css`, `vendor/` e `assets/`. O jogo precisa desses arquivos.

Não abra `game.js`, `styles.css` ou os arquivos dentro de `assets/` para jogar. No Firefox ou em outro navegador, também é possível abrir `index.html`, desde que a pasta inteira tenha sido extraída.

## Como jogar

- Dia 1 é só para conhecer o clube; não há partida nem apresentação. Levy deixa o tema de casa para o dia 2.
- Na conversa individual do dia 1, a pessoa escolhida aparece em destaque, inclusive quando o protagonista responde. A conversa muda conforme o integrante selecionado.
- Do dia 2 ao dia 7, cada tema de casa precisa ser inédito. No dia 3, faça a partida diária, aceite ou recuse a apresentação escolar, escolha sua dupla e registre no caderno uma defesa ou gambito válido.
- No dia 4, a escola visita o clube. Witty apresenta o Alien Gambit contra a Caro-Kann; Alexandra mostra uma armadilha do Gambito da Dama Aceito; Hikaru apresenta a linha principal do Duplo Muzio. Os lances corretos dos três avançam automaticamente a cada três segundos. Na vez do protagonista, você move as peças seguindo a linha; sua dupla observa de longe. **Pronto** só conclui a sequência completa; se você ainda não fez dois lances, Levy cochicha e devolve você ao tabuleiro.
- O caderno em Arquivos tem uma página visual para cada dia registrado. Use “Dia anterior” e “Próximo dia” para folhear. Cada página mostra o tema do protagonista e as aberturas, defesas ou gambitos anotados pelos integrantes presentes, com classificação, ECO e caligrafias diferentes quando disponíveis.
- Antes de cada tema, os integrantes ativos registram no caderno seus estudos daquele dia. Temas de pessoas apagadas não são acrescentados depois do desaparecimento; as anotações de dias anteriores ficam como evidência histórica.
- Os arquivos de integrante deletado só são liberados após o desaparecimento. Cada um mostra o retrato com uma corrupção visual aplicada na tela, sem alterar a imagem original. Coincidências de abertura deixam de chamar a voz de um integrante já deletado.
- Na demonstração do protagonista, a linha completa fica visível; o próximo lance destaca a peça e a casa. Você alterna os lados até o fim da sequência. Se clicar em **Pronto** cedo demais, seu progresso permanece salvo ao voltar do cochicho do Levy.
- Nos dias 5 e 6, apresente temas de casa inéditos e escolha quem ainda está no clube para a partida diária.
- O catálogo bloqueia a repetição da mesma abertura canônica. O Alien Gambit de Witty também conta como apresentação e é uma criação fictícia do clube.
- Nos dias 4, 5 e 6, o integrante escolhido para a partida desaparece depois dela. Os nomes desaparecidos ficam indisponíveis e os outros passam a negar que estavam no clube. Levy permanece como antagonista.
- O dia 7 prepara uma apresentação especial de arquivos e a última partida com Levy. O dia 8 inicia a conversa final com a fala “Agora é só eu e você, olhe para cima...”.
- No pós-história, cada uma das 36 perguntas tem respostas próprias e reações diferentes de Levy. Cada escolha avança o relógio em cinco minutos, até completar três horas. As respostas alteram a afetividade, que aparece pequena no topo e muda a maneira de Levy falar.
- O botão **Menu** durante essa conversa mostra “Vai sair sem pedir desculpas?”; **SIM** e **NÃO** saem do jogo.
- Durante uma partida, selecione uma peça branca e depois uma casa legal. O tabuleiro mantém tamanho quadrado e separado do painel de movimentos. O jogo aplica roque, en passant, promoção, xeque, mate, afogamento e empates.
- Os retratos mudam conforme a fala e os lances. O protagonista não tem retrato substituto: quando ele fala, aparece o último integrante que conversou com ele.
- No menu principal, **Continuar** usa o progresso automático. **Salvar / carregar** oferece seis espaços manuais e também permite carregar o automático. O progresso atualiza durante a história e depois de cada lance, inclusive no meio de uma partida.
- Histórico e Arquivos guardam as conversas, apresentações e partidas já encontradas.

## Retratos, cenários e ícone

- As fotos dos quatro integrantes aparecem no menu principal. A imagem do peão enviada pelo usuário é usada no ícone da página e no cabeçalho.
- Os retratos transparentes estão em `assets/portraits/`, organizados por personagem e expressão; os originais permanecem em `assets/source-portraits/`.
- A rua e a sala fornecidas pelo usuário permanecem inteiras e sem alteração em `assets/backgrounds/`.
- O caderno e o quarto enviados pelo usuário são usados intactos na preparação do dia 3.
- A preparação no quarto acompanha uma conversa longa, com várias pausas, perguntas e escolhas. Os materiais e o trabalho escrito permanecem fora de cena.

## Conteúdo

- O arco principal termina depois do desaparecimento dos três integrantes e da conversa final com Levy. O final é narrativo e não gráfico.
- Catálogo offline com mais de 3.800 aberturas e variantes. O Alien Gambit é reconhecido como criação fictícia de Witty, sem código ECO oficial.
- Partidas legais com estilos e falas diferentes para cada adversário. Resultados e movimentos ficam no histórico.
- A corrupção acontece apenas na narrativa e nos dados locais de salvamento; nenhum arquivo real é alterado ou apagado.
- Configurações de volume, velocidade e tamanho do texto, movimento reduzido, efeitos sonoros e trilha original procedural.

## Bibliotecas e dados

- `chess.js` 1.4.0 por Jeff Hlywa, licença BSD-2-Clause ([projeto oficial](https://github.com/jhlywa/chess.js)); código e aviso incluídos em `vendor/`.
- Nomes, variantes e códigos ECO de `lichess-org/chess-openings`, arquivos A–E em domínio público CC0 1.0 ([base oficial](https://github.com/lichess-org/chess-openings)); dados incluídos em `assets/openings/`.
- A estrutura narrativa usa referências públicas de [Team Salvato/DDLC](https://teamsalvato.itch.io/ddlc). A trilha oficial de DDLC não é copiada; a música do jogo é uma sequência ambiente original sintetizada localmente.

## Adicionar novas imagens

Coloque fotos originais em `assets/source-portraits/<personagem>/` e os retratos PNG transparentes em `assets/portraits/<personagem>/<expressão>.png`. Os cenários devem ficar em `assets/backgrounds/` e permanecer intactos.
