// Fruits et légumes de saison en France métropolitaine, mois par mois (0 = janvier)
export const SEASON: { fruits: string[]; legumes: string[] }[] = [
  { fruits: ['clémentine', 'orange', 'kiwi', 'pomme', 'poire', 'pamplemousse'], legumes: ['poireau', 'chou', 'endive', 'carotte', 'céleri', 'potiron', 'mâche'] },
  { fruits: ['orange', 'kiwi', 'pomme', 'poire', 'citron'], legumes: ['poireau', 'endive', 'chou-fleur', 'carotte', 'épinard', 'navet'] },
  { fruits: ['kiwi', 'pomme', 'poire', 'citron'], legumes: ['poireau', 'épinard', 'radis', 'endive', 'carotte', 'chou'] },
  { fruits: ['pomme', 'rhubarbe', 'kiwi'], legumes: ['asperge', 'radis', 'épinard', 'petits pois', 'artichaut', 'blette'] },
  { fruits: ['fraise', 'rhubarbe', 'cerise'], legumes: ['asperge', 'petits pois', 'radis', 'courgette', 'concombre', 'laitue'] },
  { fruits: ['fraise', 'cerise', 'abricot', 'melon', 'framboise'], legumes: ['courgette', 'tomate', 'haricots verts', 'concombre', 'aubergine', 'fenouil'] },
  { fruits: ['abricot', 'pêche', 'melon', 'pastèque', 'framboise', 'myrtille'], legumes: ['tomate', 'courgette', 'poivron', 'aubergine', 'haricots verts', 'maïs'] },
  { fruits: ['pêche', 'nectarine', 'prune', 'melon', 'mûre', 'figue'], legumes: ['tomate', 'poivron', 'aubergine', 'courgette', 'concombre', 'brocoli'] },
  { fruits: ['raisin', 'figue', 'prune', 'pomme', 'poire', 'mirabelle'], legumes: ['tomate', 'poivron', 'brocoli', 'courge', 'champignon', 'fenouil'] },
  { fruits: ['raisin', 'pomme', 'poire', 'coing', 'châtaigne'], legumes: ['potiron', 'butternut', 'champignon', 'brocoli', 'chou-fleur', 'céleri'] },
  { fruits: ['pomme', 'poire', 'kiwi', 'clémentine', 'châtaigne'], legumes: ['potiron', 'butternut', 'poireau', 'chou de Bruxelles', 'carotte', 'panais'] },
  { fruits: ['clémentine', 'orange', 'kiwi', 'pomme', 'poire', 'litchi'], legumes: ['potiron', 'poireau', 'chou', 'endive', 'panais', 'topinambour', 'mâche'] },
]
export const seasonNow = (d = new Date()) => SEASON[d.getMonth()]
