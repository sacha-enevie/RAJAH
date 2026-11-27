// Recettes simples, familiales et équilibrées.
// tags : allergènes/familles (gluten, lactose, oeuf, fruits-a-coque, arachide, poisson, crustaces, soja, porc, viande, sesame)
// doux : texture tendre et préparation douce (utile en récupération, à valider avec l'équipe médicale)

export interface Ingredient {
  name: string
  qty: string
  rayon: 'Fruits & légumes' | 'Épicerie' | 'Frais' | 'Boucherie & poisson' | 'Boulangerie' | 'Surgelés'
}

export interface Recipe {
  id: string
  name: string
  emoji: string
  meals: ('petitdej' | 'dejeuner' | 'diner' | 'collation')[]
  minutes: number
  ingredients: Ingredient[]
  steps: string[]
  tags: string[]
  diet: ('vegetarien' | 'vegan' | 'pescetarien' | 'omnivore')[]
  doux?: boolean
  benefits: string[] // nutriments mis en avant
}

const F = 'Fruits & légumes', E = 'Épicerie', R = 'Frais', B = 'Boucherie & poisson', P = 'Boulangerie'
const ing = (name: string, qty: string, rayon: string): Ingredient => ({ name, qty, rayon: rayon as Ingredient['rayon'] })
const ALL: Recipe['diet'] = ['omnivore', 'pescetarien', 'vegetarien', 'vegan']
const VEGE: Recipe['diet'] = ['omnivore', 'pescetarien', 'vegetarien']
const FISH: Recipe['diet'] = ['omnivore', 'pescetarien']
const MEAT: Recipe['diet'] = ['omnivore']

export const RECIPES: Recipe[] = [
  { id: 'porridge', name: 'Porridge pomme-cannelle', emoji: '🥣', meals: ['petitdej'], minutes: 8, doux: true, diet: VEGE, tags: ['gluten', 'lactose'], benefits: ['fibres', 'magnesium'],
    ingredients: [ing('Flocons d’avoine', '40 g', E), ing('Lait', '200 mL', R), ing('Pomme', '1', F), ing('Cannelle', '1 pincée', E)],
    steps: ['Chauffe le lait avec les flocons 5 minutes en remuant.', 'Ajoute la pomme râpée et la cannelle.', 'Laisse épaissir 2 minutes, c’est prêt.'] },
  { id: 'yaourt-fruits', name: 'Bol yaourt, fruits rouges et amandes', emoji: '🍓', meals: ['petitdej', 'collation'], minutes: 3, diet: VEGE, tags: ['lactose', 'fruits-a-coque'], benefits: ['calcium', 'vitC', 'prot'],
    ingredients: [ing('Yaourt nature', '1 pot', R), ing('Fruits rouges', '1 poignée', F), ing('Amandes', '10', E)],
    steps: ['Verse le yaourt dans un bol.', 'Ajoute les fruits et les amandes concassées.'] },
  { id: 'tartine-avocat', name: 'Tartine avocat-œuf', emoji: '🥑', meals: ['petitdej', 'dejeuner'], minutes: 10, diet: VEGE, tags: ['gluten', 'oeuf'], benefits: ['prot', 'fibres', 'vitB9'],
    ingredients: [ing('Pain complet', '2 tranches', P), ing('Avocat', '1/2', F), ing('Œuf', '1', R), ing('Citron', '1/2', F)],
    steps: ['Fais cuire l’œuf 6 minutes (mollet).', 'Écrase l’avocat avec un filet de citron.', 'Tartine, ajoute l’œuf et une pincée de sel.'] },
  { id: 'omelette-epinards', name: 'Omelette moelleuse aux épinards', emoji: '🍳', meals: ['petitdej', 'dejeuner', 'diner'], minutes: 10, doux: true, diet: VEGE, tags: ['oeuf'], benefits: ['prot', 'vitB9', 'vitB12'],
    ingredients: [ing('Œufs', '2', R), ing('Épinards frais', '1 poignée', F), ing('Huile d’olive', '1 c. à café', E)],
    steps: ['Fais tomber les épinards 2 minutes dans la poêle.', 'Ajoute les œufs battus.', 'Cuis à feu doux en gardant l’omelette baveuse.'] },
  { id: 'smoothie-banane', name: 'Smoothie banane-avoine', emoji: '🍌', meals: ['petitdej', 'collation'], minutes: 4, doux: true, diet: VEGE, tags: ['gluten', 'lactose'], benefits: ['potassium', 'fibres'],
    ingredients: [ing('Banane', '1', F), ing('Lait ou boisson végétale', '200 mL', R), ing('Flocons d’avoine', '2 c. à soupe', E)],
    steps: ['Mixe tous les ingrédients 30 secondes.', 'Déguste bien frais.'] },
  { id: 'veloute-potiron', name: 'Velouté de potiron', emoji: '🎃', meals: ['dejeuner', 'diner'], minutes: 30, doux: true, diet: ALL, tags: [], benefits: ['vitC', 'potassium'],
    ingredients: [ing('Potiron', '600 g', F), ing('Pomme de terre', '1', F), ing('Oignon', '1', F), ing('Bouillon de légumes', '1 cube', E)],
    steps: ['Coupe les légumes en cubes.', 'Couvre d’eau avec le bouillon, cuis 20 minutes.', 'Mixe finement. Un filet de crème si tu aimes.'] },
  { id: 'soupe-carottes', name: 'Soupe carottes-gingembre', emoji: '🥕', meals: ['dejeuner', 'diner'], minutes: 25, doux: true, diet: ALL, tags: [], benefits: ['vitC', 'fibres'],
    ingredients: [ing('Carottes', '500 g', F), ing('Gingembre frais', '1 petit morceau', F), ing('Oignon', '1', F), ing('Lait de coco', '10 cL', E)],
    steps: ['Fais revenir l’oignon, ajoute carottes et gingembre.', 'Couvre d’eau, cuis 20 minutes.', 'Mixe avec le lait de coco.'] },
  { id: 'saumon-patate-douce', name: 'Saumon, purée de patate douce', emoji: '🐟', meals: ['dejeuner', 'diner'], minutes: 25, doux: true, diet: FISH, tags: ['poisson'], benefits: ['vitD', 'prot', 'vitB12'],
    ingredients: [ing('Pavé de saumon', '1', B), ing('Patate douce', '1', F), ing('Citron', '1/2', F)],
    steps: ['Cuis la patate douce 15 minutes à l’eau, écrase-la.', 'Cuis le saumon 10 minutes au four à 180 °C.', 'Arrose de citron et sers.'] },
  { id: 'cabillaud-courgettes', name: 'Cabillaud vapeur et courgettes fondantes', emoji: '🐠', meals: ['dejeuner', 'diner'], minutes: 20, doux: true, diet: FISH, tags: ['poisson'], benefits: ['prot', 'potassium'],
    ingredients: [ing('Filet de cabillaud', '1', B), ing('Courgettes', '2', F), ing('Riz', '60 g', E), ing('Huile d’olive', '1 c. à soupe', E)],
    steps: ['Cuis le riz.', 'Fais fondre les courgettes en dés à la poêle 10 minutes.', 'Cuis le poisson 8 minutes à la vapeur.'] },
  { id: 'poulet-riz-carottes', name: 'Poulet tendre, riz et carottes', emoji: '🍗', meals: ['dejeuner', 'diner'], minutes: 25, doux: true, diet: MEAT, tags: [], benefits: ['prot', 'zinc'],
    ingredients: [ing('Blanc de poulet', '1', B), ing('Riz', '60 g', E), ing('Carottes', '2', F), ing('Bouillon', '1 cube', E)],
    steps: ['Cuis le riz.', 'Fais pocher le poulet et les carottes en rondelles 15 minutes dans le bouillon.', 'Sers ensemble avec un peu de bouillon.'] },
  { id: 'dal-lentilles', name: 'Dal de lentilles corail', emoji: '🍛', meals: ['dejeuner', 'diner'], minutes: 25, diet: ALL, tags: [], benefits: ['fer', 'fibres', 'prot', 'vitB9'],
    ingredients: [ing('Lentilles corail', '80 g', E), ing('Lait de coco', '10 cL', E), ing('Tomates concassées', '1/2 boîte', E), ing('Curry doux', '1 c. à café', E), ing('Riz', '60 g', E)],
    steps: ['Rince les lentilles.', 'Cuis-les 15 minutes avec tomates, curry et 30 cL d’eau.', 'Ajoute le lait de coco et sers avec le riz.'] },
  { id: 'buddha-bowl', name: 'Buddha bowl pois chiches et légumes rôtis', emoji: '🥗', meals: ['dejeuner'], minutes: 30, diet: ALL, tags: ['sesame'], benefits: ['fibres', 'fer', 'magnesium'],
    ingredients: [ing('Pois chiches', '1 petite boîte', E), ing('Quinoa', '60 g', E), ing('Poivron rouge', '1', F), ing('Patate douce', '1/2', F), ing('Tahini', '1 c. à soupe', E)],
    steps: ['Rôtis poivron, patate douce et pois chiches 25 minutes à 200 °C.', 'Cuis le quinoa.', 'Assemble et nappe de sauce tahini-citron.'] },
  { id: 'pates-brocoli', name: 'Pâtes au brocoli et parmesan', emoji: '🍝', meals: ['dejeuner', 'diner'], minutes: 15, diet: VEGE, tags: ['gluten', 'lactose'], benefits: ['vitC', 'calcium'],
    ingredients: [ing('Pâtes', '80 g', E), ing('Brocoli', '1/2', F), ing('Parmesan', '20 g', R), ing('Ail', '1 gousse', F)],
    steps: ['Cuis les pâtes avec les fleurettes de brocoli.', 'Égoutte, ajoute l’ail revenu dans l’huile d’olive.', 'Parsème de parmesan.'] },
  { id: 'salade-lentilles', name: 'Salade de lentilles, feta et herbes', emoji: '🥙', meals: ['dejeuner'], minutes: 15, diet: VEGE, tags: ['lactose'], benefits: ['fer', 'fibres', 'prot'],
    ingredients: [ing('Lentilles cuites', '150 g', E), ing('Feta', '40 g', R), ing('Tomates cerises', '8', F), ing('Persil', '1 bouquet', F)],
    steps: ['Mélange lentilles, tomates coupées et persil.', 'Émiette la feta.', 'Assaisonne huile de colza + vinaigre.'] },
  { id: 'tofu-saute', name: 'Tofu sauté aux légumes croquants', emoji: '🥢', meals: ['dejeuner', 'diner'], minutes: 20, diet: ALL, tags: ['soja'], benefits: ['calcium', 'prot', 'vitC'],
    ingredients: [ing('Tofu ferme', '150 g', R), ing('Poivron', '1', F), ing('Brocoli', '1/2', F), ing('Sauce soja', '1 c. à soupe', E), ing('Riz', '60 g', E)],
    steps: ['Dore le tofu en cubes.', 'Ajoute les légumes, saute 6 minutes.', 'Déglace à la sauce soja, sers avec le riz.'] },
  { id: 'ratatouille-oeuf', name: 'Ratatouille et œuf poché', emoji: '🍅', meals: ['dejeuner', 'diner'], minutes: 40, diet: VEGE, tags: ['oeuf'], benefits: ['vitC', 'fibres'],
    ingredients: [ing('Courgette', '1', F), ing('Aubergine', '1', F), ing('Poivron', '1', F), ing('Tomates', '3', F), ing('Œuf', '1', R)],
    steps: ['Coupe les légumes, fais-les mijoter 30 minutes.', 'Poche l’œuf 3 minutes.', 'Dépose-le sur la ratatouille.'] },
  { id: 'hachis-lentilles', name: 'Parmentier de lentilles', emoji: '🥧', meals: ['diner'], minutes: 40, doux: true, diet: VEGE, tags: ['lactose'], benefits: ['fer', 'prot', 'fibres'],
    ingredients: [ing('Lentilles vertes cuites', '200 g', E), ing('Pommes de terre', '400 g', F), ing('Carotte', '1', F), ing('Lait', '10 cL', R)],
    steps: ['Prépare une purée avec les pommes de terre et le lait.', 'Mélange lentilles et carotte râpée revenue.', 'Recouvre de purée, gratine 15 minutes.'] },
  { id: 'sardines-tartine', name: 'Tartines de sardines et crudités', emoji: '🥪', meals: ['dejeuner'], minutes: 8, diet: FISH, tags: ['gluten', 'poisson'], benefits: ['vitD', 'calcium', 'vitB12'],
    ingredients: [ing('Sardines', '1 boîte', E), ing('Pain au levain', '2 tranches', P), ing('Concombre', '1/2', F), ing('Citron', '1/2', F)],
    steps: ['Écrase les sardines avec le citron.', 'Tartine et ajoute le concombre en lamelles.'] },
  { id: 'quinoa-legumes', name: 'Quinoa doux aux légumes fondants', emoji: '🍲', meals: ['dejeuner', 'diner'], minutes: 25, doux: true, diet: ALL, tags: [], benefits: ['magnesium', 'fer'],
    ingredients: [ing('Quinoa', '60 g', E), ing('Courgette', '1', F), ing('Carotte', '1', F), ing('Huile d’olive', '1 c. à soupe', E)],
    steps: ['Cuis le quinoa 12 minutes.', 'Fais fondre les légumes en petits dés 10 minutes à couvert.', 'Mélange avec un filet d’huile d’olive.'] },
  { id: 'dinde-puree', name: 'Escalope de dinde, purée de carottes', emoji: '🥕', meals: ['dejeuner', 'diner'], minutes: 25, doux: true, diet: MEAT, tags: [], benefits: ['prot', 'vitB12'],
    ingredients: [ing('Escalope de dinde', '1', B), ing('Carottes', '3', F), ing('Pomme de terre', '1', F)],
    steps: ['Cuis carottes et pomme de terre 20 minutes, mixe en purée.', 'Cuis l’escalope à la poêle à feu doux.'] },
  { id: 'chili-sin-carne', name: 'Chili sin carne', emoji: '🌶️', meals: ['dejeuner', 'diner'], minutes: 30, diet: ALL, tags: [], benefits: ['fibres', 'fer', 'prot'],
    ingredients: [ing('Haricots rouges', '1 boîte', E), ing('Tomates concassées', '1 boîte', E), ing('Poivron', '1', F), ing('Maïs', '1 petite boîte', E), ing('Riz', '60 g', E)],
    steps: ['Fais revenir le poivron.', 'Ajoute tomates, haricots, maïs et épices, mijote 20 minutes.', 'Sers avec le riz.'] },
  { id: 'compote-poire', name: 'Compote poire-vanille tiède', emoji: '🍐', meals: ['collation', 'petitdej'], minutes: 15, doux: true, diet: ALL, tags: [], benefits: ['fibres'],
    ingredients: [ing('Poires', '2', F), ing('Vanille', '1/2 gousse', E)],
    steps: ['Coupe les poires, cuis-les 10 minutes à couvert avec un fond d’eau et la vanille.', 'Écrase à la fourchette.'] },
  { id: 'energy-balls', name: 'Bouchées dattes-cacao', emoji: '🍫', meals: ['collation'], minutes: 10, diet: ALL, tags: ['fruits-a-coque'], benefits: ['magnesium', 'fer'],
    ingredients: [ing('Dattes', '8', E), ing('Amandes en poudre', '50 g', E), ing('Cacao', '1 c. à soupe', E)],
    steps: ['Mixe tous les ingrédients.', 'Forme des petites boules, garde au frais.'] },
  { id: 'fromage-blanc-kiwi', name: 'Fromage blanc, kiwi et graines de chia', emoji: '🥝', meals: ['collation', 'petitdej'], minutes: 3, diet: VEGE, tags: ['lactose'], benefits: ['vitC', 'prot', 'calcium'],
    ingredients: [ing('Fromage blanc', '150 g', R), ing('Kiwi', '1', F), ing('Graines de chia', '1 c. à café', E)],
    steps: ['Coupe le kiwi, ajoute-le au fromage blanc avec les graines.'] },
  { id: 'risotto-champignons', name: 'Risotto crémeux aux champignons', emoji: '🍄', meals: ['diner'], minutes: 30, doux: true, diet: VEGE, tags: ['lactose'], benefits: ['vitD', 'potassium'],
    ingredients: [ing('Riz arborio', '70 g', E), ing('Champignons de Paris', '200 g', F), ing('Bouillon de légumes', '1 cube', E), ing('Parmesan', '20 g', R)],
    steps: ['Fais revenir le riz, puis ajoute le bouillon louche par louche pendant 18 minutes.', 'Ajoute les champignons poêlés et le parmesan.'] },
  { id: 'galette-sarrasin', name: 'Galette de sarrasin œuf-épinards', emoji: '🥞', meals: ['dejeuner', 'diner'], minutes: 15, diet: VEGE, tags: ['oeuf', 'lactose'], benefits: ['magnesium', 'prot'],
    ingredients: [ing('Galette de sarrasin', '1', R), ing('Œuf', '1', R), ing('Épinards', '1 poignée', F), ing('Comté râpé', '20 g', R)],
    steps: ['Chauffe la galette, ajoute les épinards et le fromage.', 'Casse l’œuf au centre, couvre 3 minutes.', 'Replie les bords.'] },
  // Inspirations marché frais et épicerie du monde (comme chez Grand Frais)
  { id: 'bowl-quinoa-houmous', name: 'Bowl quinoa, légumes rôtis et houmous', emoji: '🥗', meals: ['dejeuner', 'diner'], minutes: 30, diet: ALL, tags: ['sesame'], benefits: ['fibres', 'fer', 'magnesium'],
    ingredients: [ing('Quinoa', '60 g', E), ing('Courgette', '1', F), ing('Poivron rouge', '1', F), ing('Patate douce', '1/2', F), ing('Houmous', '2 c. à soupe', R), ing('Pousses d’épinards', '1 poignée', F)],
    steps: ['Rôtis les légumes en cubes 25 minutes à 200 °C avec un filet d’huile d’olive.', 'Cuis le quinoa 12 minutes.', 'Dresse le bol : quinoa, pousses d’épinards, légumes rôtis et une belle cuillère de houmous.'] },
  { id: 'salade-grecque', name: 'Salade grecque', emoji: '🫒', meals: ['dejeuner', 'diner'], minutes: 10, diet: VEGE, tags: ['lactose'], benefits: ['calcium', 'vitC'],
    ingredients: [ing('Tomates', '2', F), ing('Concombre', '1/2', F), ing('Oignon rouge', '1/4', F), ing('Feta', '60 g', R), ing('Olives de Kalamata', '8', E), ing('Pain pita', '1', P)],
    steps: ['Coupe tomates, concombre et oignon en morceaux.', 'Ajoute la feta en dés et les olives.', 'Assaisonne d’huile d’olive, d’origan et sers avec le pain pita.'] },
  { id: 'tajine-legumes', name: 'Tajine de légumes aux pois chiches', emoji: '🍲', meals: ['dejeuner', 'diner'], minutes: 40, doux: true, diet: ALL, tags: [], benefits: ['fibres', 'fer', 'potassium'],
    ingredients: [ing('Carottes', '2', F), ing('Courgette', '1', F), ing('Pois chiches cuits', '200 g', E), ing('Abricots secs', '4', E), ing('Ras el hanout', '1 c. à café', E), ing('Semoule', '60 g', E)],
    steps: ['Fais revenir les légumes en morceaux avec le ras el hanout.', 'Ajoute pois chiches, abricots et un verre d’eau, mijote 30 minutes.', 'Sers avec la semoule.'] },
  { id: 'poke-saumon', name: 'Poke bowl saumon, avocat, edamame', emoji: '🍣', meals: ['dejeuner', 'diner'], minutes: 20, diet: FISH, tags: ['poisson', 'soja', 'sesame'], benefits: ['prot', 'vitD', 'vitB12'],
    ingredients: [ing('Pavé de saumon', '1', B), ing('Riz', '60 g', E), ing('Avocat', '1/2', F), ing('Edamame', '1 poignée', F), ing('Mangue', '1/4', F), ing('Sauce soja', '1 c. à soupe', E), ing('Graines de sésame', '1 c. à café', E)],
    steps: ['Cuis le riz et laisse tiédir.', 'Coupe le saumon (cuit ou très frais), l’avocat et la mangue en dés.', 'Dresse le bol, arrose de sauce soja et parsème de sésame.'] },
  { id: 'shakshuka', name: 'Shakshuka (œufs à la tomate et poivrons)', emoji: '🍳', meals: ['petitdej', 'dejeuner', 'diner'], minutes: 25, doux: true, diet: VEGE, tags: ['oeuf'], benefits: ['prot', 'vitC', 'vitB12'],
    ingredients: [ing('Œufs', '2', R), ing('Poivron rouge', '1', F), ing('Tomates concassées', '1 boîte', E), ing('Oignon', '1', F), ing('Cumin', '1 pincée', E), ing('Coriandre fraîche', 'quelques brins', F)],
    steps: ['Fais fondre oignon et poivron 8 minutes.', 'Ajoute tomates et cumin, mijote 10 minutes.', 'Creuse deux puits, casse les œufs, couvre 6 minutes. Parsème de coriandre.'] },
  { id: 'burrata-tomates', name: 'Burrata, tomates anciennes et basilic', emoji: '🍅', meals: ['dejeuner', 'diner'], minutes: 8, diet: VEGE, tags: ['lactose', 'gluten'], benefits: ['calcium', 'vitC'],
    ingredients: [ing('Burrata', '1', R), ing('Tomates anciennes', '2', F), ing('Basilic frais', '1 bouquet', F), ing('Pain au levain', '2 tranches', P)],
    steps: ['Coupe les tomates en tranches.', 'Pose la burrata au centre, ajoute basilic, huile d’olive et poivre.', 'Sers avec le pain grillé.'] },
  { id: 'wok-crevettes', name: 'Wok de légumes croquants et crevettes', emoji: '🍤', meals: ['dejeuner', 'diner'], minutes: 20, diet: FISH, tags: ['crustaces', 'soja'], benefits: ['prot', 'vitC', 'zinc'],
    ingredients: [ing('Crevettes décortiquées', '150 g', B), ing('Brocoli', '1/2', F), ing('Pois gourmands', '1 poignée', F), ing('Carotte', '1', F), ing('Nouilles de riz', '60 g', E), ing('Gingembre frais', '1 morceau', F), ing('Sauce soja', '1 c. à soupe', E)],
    steps: ['Fais tremper les nouilles.', 'Saisis les légumes 5 minutes au wok avec le gingembre.', 'Ajoute crevettes et sauce soja 3 minutes, puis les nouilles.'] },
  { id: 'salade-exotique', name: 'Salade de fruits exotiques', emoji: '🥭', meals: ['collation', 'petitdej'], minutes: 8, doux: true, diet: ALL, tags: [], benefits: ['vitC', 'potassium'],
    ingredients: [ing('Mangue', '1/2', F), ing('Ananas', '2 tranches', F), ing('Fruit de la passion', '1', F), ing('Menthe fraîche', 'quelques feuilles', F)],
    steps: ['Coupe mangue et ananas en dés.', 'Ajoute la pulpe du fruit de la passion et la menthe ciselée.'] },
  { id: 'taboule-libanais', name: 'Taboulé libanais persil-menthe', emoji: '🌿', meals: ['dejeuner', 'diner'], minutes: 15, diet: ALL, tags: ['gluten'], benefits: ['vitC', 'fer', 'vitB9'],
    ingredients: [ing('Persil plat', '2 bouquets', F), ing('Menthe fraîche', '1 bouquet', F), ing('Tomates', '2', F), ing('Boulgour', '30 g', E), ing('Citron', '1', F)],
    steps: ['Fais gonfler le boulgour 10 minutes dans de l’eau chaude.', 'Hache finement persil, menthe et tomates.', 'Mélange avec le jus de citron et l’huile d’olive.'] },
  { id: 'dattes-amandes', name: 'Dattes Medjool et amandes', emoji: '🌴', meals: ['collation'], minutes: 1, diet: ALL, tags: ['fruits-a-coque'], benefits: ['magnesium', 'potassium', 'fibres'],
    ingredients: [ing('Dattes Medjool', '2', F), ing('Amandes', '8', E)],
    steps: ['Ouvre les dattes, glisse une amande à la place du noyau. Simple et gourmand.'] },

]
