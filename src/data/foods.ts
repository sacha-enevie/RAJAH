import type { Food, Nutrients, NutrientKey } from '../lib/types'

/*
  Table locale d'aliments courants, valeurs moyennes pour 100 g, arrondies d'après la
  table de composition CIQUAL (ANSES). Elle permet de fonctionner hors-ligne.
  Pour importer la table CIQUAL complète (≈ 3 200 aliments) : voir scripts/import-ciqual.mjs.
  Ordre des colonnes :
  nom | catégorie | portion g | libellé portion | kcal | prot | gluc | lip | sucres | fibres |
  vitC mg | vitD µg | B9 µg | B12 µg | fer mg | calcium mg | magnésium mg | potassium mg | zinc mg |
  couleurs | tags | synonymes
  Une case vide = valeur indisponible.
*/
const RAW = `
Pomme|Fruits|150|1 pomme|54|0.3|11.6|0.2|11|1.6|5|0|4|0|0.1|5|5|120|0.1|rouge|doux|pommes
Banane|Fruits|120|1 banane|90|1.1|19.7|0.3|15|2|8|0|20|0|0.3|6|30|360|0.2|jaune|doux|bananes
Orange|Fruits|150|1 orange|46|0.8|8.4|0.2|8|2|53|0|30|0|0.1|30|11|170|0.1|orange||oranges
Kiwi|Fruits|80|1 kiwi|57|1.1|10.4|0.6|9.8|2.8|80|0|25|0|0.3|35|16|300|0.1|vert||kiwis
Fraise|Fruits|125|1 barquette|38|0.7|6.6|0.3|6|1.9|60|0|60|0|0.4|16|13|160|0.1|rouge||fraises
Framboise|Fruits|125|1 barquette|47|1.2|5.8|0.3|5|6|26|0|21|0|0.7|25|22|150|0.4|rouge||framboises
Myrtille|Fruits|100|1 bol|58|0.9|10.7|0.3|10|2.4|10|0|6|0|0.3|6|6|77|0.2|violet||myrtilles
Raisin|Fruits|125|1 grappe|72|0.6|16.1|0.2|16|0.9|4|0|2|0|0.3|10|7|190|0.1|violet||raisins
Poire|Fruits|150|1 poire|50|0.4|10.6|0.2|9.5|3|4|0|7|0|0.2|9|7|120|0.1|vert|doux|poires
Pêche|Fruits|150|1 pêche|41|0.7|8.6|0.1|8.4|1.5|7|0|4|0|0.2|5|8|190|0.1|orange||peches,nectarine
Abricot|Fruits|40|1 abricot|45|0.9|9|0.1|9|1.8|7|0|5|0|0.3|13|9|260|0.1|orange||abricots
Mangue|Fruits|150|1/2 mangue|64|0.6|14|0.3|13.7|1.7|37|0|43|0|0.2|11|10|170|0.1|orange||mangues
Ananas|Fruits|150|2 tranches|55|0.5|11.3|0.2|11|1.4|47|0|15|0|0.2|13|12|130|0.1|jaune||
Clémentine|Fruits|60|1 clémentine|47|0.8|9.2|0.2|9|1.7|41|0|24|0|0.1|30|10|160|0.1|orange||clementines,mandarine
Compote de pomme sans sucre ajouté|Fruits|100|1 pot|60|0.3|13|0.2|12|1.5|2|0|2|0|0.2|4|3|100|0|jaune|doux|compote
Avocat|Fruits|100|1/2 avocat|205|1.6|0.8|20.6|0.4|3.6|10|0|80|0|0.4|9|25|430|0.5|vert|doux|avocats
Dattes séchées|Fruits secs|30|3 dattes|300|2.5|65|0.4|64|7|0|0|19|0|0.4|50|43|650|0.3|||dattes
Pruneaux|Fruits secs|30|4 pruneaux|240|2.2|56|0.4|38|7|1|0|4|0|0.9|43|41|730|0.4|violet||pruneau
Amandes|Oléagineux|30|1 poignée|634|25|7|52|4.5|11|0|0|50|0|3.7|270|270|720|3.1||fruits-a-coque|amande
Noix|Oléagineux|30|1 poignée|700|15|7|68|2.6|6|1|0|98|0|2.5|90|150|440|2.9||fruits-a-coque|cerneaux
Noix de cajou|Oléagineux|30|1 poignée|605|19|25|46|5.9|3.3|0|0|25|0|6|37|290|660|5.6||fruits-a-coque|cajou
Graines de chia|Oléagineux|15|1 c. à soupe|486|17|7.7|31|0|34|1.6|0|49|0|7.7|630|335|407|4.6|||chia
Beurre de cacahuète|Oléagineux|15|1 c. à soupe|630|25|13|50|6|6|0|0|90|0|1.9|50|170|650|2.8||arachide|cacahuete,arachide
Carotte|Légumes|100|1 carotte|36|0.6|6.6|0.3|5.5|2.7|4|0|20|0|0.3|33|11|280|0.2|orange|doux|carottes
Carotte cuite|Légumes|100|1 portion|27|0.6|4.7|0.2|3.7|2.3|2|0|15|0|0.3|30|10|200|0.2|orange|doux|carottes cuites
Tomate|Légumes|100|1 tomate|19|0.9|2.5|0.3|2.5|1.2|14|0|20|0|0.2|9|9|240|0.1|rouge||tomates
Concombre|Légumes|100|1/3 concombre|13|0.6|1.8|0.1|1.7|0.6|3|0|10|0|0.2|15|8|150|0.1|vert||
Courgette cuite|Légumes|150|1 portion|16|0.9|1.4|0.4|1.4|1.4|7|0|20|0|0.3|20|17|240|0.2|vert|doux|courgettes,courgette
Brocoli cuit|Légumes|150|1 portion|29|2.6|2.3|0.6|1.2|2.4|60|0|90|0|0.6|45|19|180|0.4|vert||brocolis,broccoli
Épinards cuits|Légumes|150|1 portion|21|2.7|0.9|0.5|0.5|2.4|8|0|140|0|2.1|140|70|300|0.6|vert||epinards
Haricots verts cuits|Légumes|150|1 portion|30|1.9|4.1|0.2|1.4|3.3|6|0|30|0|0.7|50|20|160|0.3|vert|doux|haricots verts
Petits pois cuits|Légumes|100|1 portion|70|5|8.6|0.5|3.6|5.5|10|0|50|0|1.5|25|28|250|0.9|vert||petits pois
Poivron rouge|Légumes|100|1/2 poivron|30|0.9|5.3|0.3|4.5|1.9|140|0|45|0|0.4|9|12|210|0.2|rouge||poivrons,poivron
Salade verte|Légumes|50|1 bol|15|1.2|1.7|0.3|1.2|1.3|5|0|70|0|0.6|30|10|240|0.2|vert||laitue,salade,mache
Champignons de Paris cuits|Légumes|100|1 portion|28|2.2|1.5|0.5|0.3|2.3|1|0.2|20|0.1|0.4|5|10|300|0.7|||champignons
Chou-fleur cuit|Légumes|150|1 portion|22|1.8|2.2|0.4|1.9|2.4|30|0|45|0|0.3|17|10|140|0.2|blanc||chou fleur
Betterave cuite|Légumes|100|1 portion|47|1.7|8.6|0.2|7.9|2.2|3|0|70|0|0.8|16|23|300|0.3|violet||betteraves
Potiron cuit|Légumes|150|1 portion|20|0.7|3.6|0.1|2.2|1.2|6|0|10|0|0.3|17|9|220|0.2|orange|doux|potiron,courge,butternut,citrouille
Patate douce cuite|Féculents|150|1 portion|86|1.6|18|0.1|6.5|3|12|0|6|0|0.7|30|25|400|0.3|orange|doux|patate douce
Pomme de terre cuite|Féculents|150|2 pommes de terre|80|2|17|0.1|0.7|1.8|9|0|20|0|0.4|5|20|380|0.3||doux|pommes de terre,patate
Purée de pommes de terre|Féculents|200|1 portion|90|2|12|3.7|1.5|1.3|5|0.1|10|0.1|0.3|30|14|300|0.3||doux,lactose|puree
Frites|Féculents|150|1 portion|240|3|31|11|0.4|3|5|0|20|0|0.7|10|25|500|0.4|||frite
Riz blanc cuit|Féculents|150|1 assiette|145|2.7|31|0.6|0|0.6|0|0|3|0|0.2|5|10|30|0.5||doux|riz
Riz complet cuit|Féculents|150|1 assiette|145|3|29|1|0.4|2|0|0|5|0|0.4|5|40|80|0.7|||riz complet
Pâtes cuites|Féculents|200|1 assiette|140|5|28|0.9|0.6|1.8|0|0|7|0|0.4|9|18|50|0.5||gluten,doux|pates,spaghetti,tagliatelles,macaroni,penne
Pâtes complètes cuites|Féculents|200|1 assiette|150|5.8|28|1|0.8|4|0|0|7|0|1.1|12|40|90|0.9||gluten|pates completes
Quinoa cuit|Féculents|150|1 portion|130|4.4|21|2|0.9|2.8|0|0|42|0|1.5|17|64|170|1.1|||quinoa
Semoule cuite|Féculents|150|1 portion|115|3.8|23|0.2|0.1|1.4|0|0|15|0|0.2|8|15|60|0.3||gluten,doux|couscous
Lentilles cuites|Légumineuses|150|1 portion|125|9.7|16|0.5|0.5|7.9|1|0|180|0|2.6|19|36|370|1.3|||lentilles
Pois chiches cuits|Légumineuses|150|1 portion|140|8|17|2.5|1.5|7|1|0|170|0|2.3|46|40|290|1.3|||pois chiches
Haricots rouges cuits|Légumineuses|150|1 portion|115|8.7|14|0.5|0.3|8|1|0|130|0|2.2|35|45|400|1|rouge||haricots rouges
Houmous|Légumineuses|50|2 c. à soupe|300|7.5|12|25|0.5|5|1|0|60|0|2|40|50|230|1.4||sesame|hummus
Tofu nature|Légumineuses|100|1 portion|125|12.5|1.5|7.5|0.5|1.5|0|0|30|0|2|350|60|150|1.2||soja|tofu
Pain blanc (baguette)|Pains & céréales|50|1/5 de baguette|270|9|55|1.5|2.8|2.5|0|0|30|0|1|20|25|130|0.8||gluten|baguette,pain
Pain complet|Pains & céréales|40|1 tranche|240|9.5|42|2.5|3|7|0|0|40|0|2|30|70|250|1.7||gluten|pain complet
Pain de mie|Pains & céréales|25|1 tranche|275|8.5|49|4.5|6|3|0|0|25|0|1|80|24|130|0.7||gluten|pain de mie
Pain au levain|Pains & céréales|40|1 tranche|250|8.8|48|1.5|1.5|4|0|0|25|0|1.3|25|35|190|0.9||gluten|levain
Flocons d'avoine|Pains & céréales|40|4 c. à soupe|370|13|58|7|1|10|0|0|30|0|4|50|130|360|3||gluten|avoine,porridge
Muesli sans sucre ajouté|Pains & céréales|40|1 bol|370|10|60|7|15|8|1|0|50|0|3|60|100|400|2||gluten,fruits-a-coque|muesli
Céréales du petit-déjeuner|Pains & céréales|30|1 bol|380|8|80|2|25|4|0|4|200|1|8|100|40|200|1||gluten|cereales
Biscotte|Pains & céréales|10|1 biscotte|410|11|74|6|6|4|0|0|30|0|1.4|40|35|190|0.8||gluten|biscottes
Galette de riz|Pains & céréales|10|1 galette|385|8|80|3|0.5|3|0|0|10|0|1|10|110|250|1.7||doux|galettes de riz
Croissant|Pains & céréales|60|1 croissant|420|8|46|22|8|2|0|0.3|40|0.1|1|35|20|130|0.6||gluten,lactose|croissants
Œuf|Œufs|50|1 œuf|140|12.5|0.3|9.8|0.3|0|0|2|50|1.5|1.8|60|12|140|1.1||oeuf,doux|oeufs,oeuf dur,oeuf au plat,oeufs brouilles,omelette
Blanc de poulet cuit|Viandes|120|1 filet|150|30|0|2.5|0|0|0|0.1|8|0.3|0.6|10|30|350|1|||poulet,blanc de poulet,volaille
Dinde cuite|Viandes|120|1 escalope|140|29|0|2|0|0|0|0.1|8|0.4|0.9|10|30|330|1.6||doux|dinde,escalope
Steak haché 5% cuit|Viandes|100|1 steak|170|27|0|7|0|0|0|0.1|10|2.5|2.5|10|25|350|6||viande|steak hache,boeuf,steak
Jambon blanc|Viandes|40|1 tranche|110|20|0.6|3|0.6|0|0|0.4|3|0.4|0.6|8|20|350|1.6||porc,doux|jambon
Rôti de porc cuit|Viandes|120|1 tranche|170|28|0|6.5|0|0|0|0.6|3|0.8|1|10|25|380|2.6||porc|porc
Saumon cuit|Poissons|120|1 pavé|200|23|0|12|0|0|0|9|25|3|0.4|10|30|380|0.5||poisson,doux|saumon
Cabillaud cuit|Poissons|120|1 filet|100|23|0|0.9|0|0|0|1|10|1|0.2|15|30|330|0.5||poisson,doux|colin,merlu,poisson blanc,cabillaud
Thon au naturel|Poissons|80|1 petite boîte|115|26|0|1|0|0|0|3|5|3|1.1|12|30|250|0.6||poisson|thon
Sardines à l'huile|Poissons|60|1/2 boîte|220|24|0|14|0|0|0|8|10|9|2.5|380|40|360|2.2||poisson|sardines
Crevettes cuites|Poissons|80|1 portion|95|21|0|1.2|0|0|0|0.1|10|1.2|0.5|90|35|170|1.3||crustaces|crevette
Lait demi-écrémé|Laitiers|200|1 verre|46|3.3|4.8|1.6|4.8|0|1|0.03|5|0.3|0|120|11|160|0.4||lactose|lait
Boisson végétale amande enrichie|Laitiers|200|1 verre|20|0.5|2.5|1.2|2.4|0.3|0|0.75|0|0.38|0.1|120|5|30|0.1||fruits-a-coque|lait amande,boisson amande
Boisson au soja enrichie|Laitiers|200|1 verre|40|3.3|2|1.9|1.5|0.5|0|0.75|10|0.38|0.4|120|17|140|0.3||soja|lait soja
Yaourt nature|Laitiers|125|1 pot|60|4.2|5|3.2|5|0|1|0.05|10|0.3|0.1|150|13|190|0.5||lactose,doux|yaourt,yogourt
Yaourt grec|Laitiers|150|1 pot|120|5.5|4|9|4|0|0|0.1|10|0.4|0.1|130|12|170|0.5||lactose|yaourt grec
Fromage blanc 3%|Laitiers|100|1 portion|75|7.5|4|3.2|4|0|0|0.03|15|0.4|0.1|120|9|150|0.4||lactose,doux|fromage blanc
Skyr|Laitiers|150|1 pot|60|10|4|0.2|4|0|0|0|15|0.5|0.1|130|12|160|0.5||lactose|skyr
Comté|Fromages|30|1 portion|410|28|0|33|0|0|0|0.5|10|1.6|0.2|1000|35|90|4||lactose|comte,gruyere,emmental,fromage
Camembert|Fromages|30|1 portion|280|20|0.5|22|0.5|0|0|0.3|60|1.1|0.2|370|19|130|2.5||lactose|camembert,brie
Mozzarella|Fromages|60|1/2 boule|240|18|1|18|1|0|0|0.2|10|1|0.2|400|17|90|2.3||lactose|mozzarella
Feta|Fromages|30|1 portion|270|15|1|22|1|0|0|0.4|30|1.5|0.4|380|20|80|2.8||lactose|feta
Fromage de chèvre frais|Fromages|30|1 portion|210|12|2|17|2|0|0|0.2|50|0.2|0.2|120|12|150|0.6||lactose|chevre
Beurre|Matières grasses|10|1 noisette|745|0.7|0.6|82|0.6|0|0|1|3|0.1|0|15|2|20|0||lactose|beurre
Huile d'olive|Matières grasses|10|1 c. à soupe|900|0|0|100|0|0|0|0|0|0|0.3|1|0|1|0|||huile,huile olive
Huile de colza|Matières grasses|10|1 c. à soupe|900|0|0|100|0|0|0|0|0|0|0|0|0|0|0|||colza
Crème fraîche légère|Matières grasses|30|2 c. à soupe|170|2.8|4|15|4|0|0|0.1|5|0.2|0.1|100|10|130|0.3||lactose|creme
Chocolat noir 70%|Sucré|20|2 carrés|580|8|31|42|28|11|0|0|10|0|11|70|200|700|3.3||lactose|chocolat
Chocolat au lait|Sucré|20|2 carrés|545|7.5|55|32|53|2|0|0.4|10|0.6|1.5|200|60|400|1.2||lactose|chocolat lait
Miel|Sucré|10|1 c. à café|320|0.4|80|0|80|0|1|0|2|0|0.4|5|2|50|0.2|||miel
Confiture|Sucré|20|1 c. à soupe|245|0.5|60|0.2|55|1|5|0|0|0|0.3|10|5|80|0|||confiture
Biscuits secs|Sucré|25|3 biscuits|450|7|72|14|25|2.5|0|0|10|0|1.5|60|20|120|0.6||gluten,lactose|biscuits,petit beurre
Gâteau maison|Sucré|80|1 part|380|5.5|50|17|30|1|0|0.5|15|0.3|1|50|15|120|0.4||gluten,oeuf,lactose|gateau,cake
Glace vanille|Sucré|60|1 boule|200|3.5|24|10|22|0|0.5|0.1|5|0.3|0.1|120|11|180|0.4||lactose|glace
Pizza margherita|Plats|250|1/2 pizza|240|10|28|9|3|2|3|0.1|15|0.4|1|170|20|200|1||gluten,lactose|pizza
Quiche lorraine|Plats|150|1 part|270|10|17|18|1.5|0.8|0|0.6|20|0.6|0.8|150|15|150|1.1||gluten,lactose,oeuf,porc|quiche
Lasagnes|Plats|300|1 portion|140|7.5|12|6.5|2.5|1|3|0.1|10|0.5|0.8|100|20|200|1.3||gluten,lactose,viande|lasagne
Soupe de légumes|Plats|250|1 bol|35|1|5|1|2|1.3|5|0|15|0|0.4|20|8|200|0.2|orange|doux|soupe,veloute,potage
Velouté de potiron|Plats|250|1 bol|45|1|6|1.8|3|1.2|5|0|15|0|0.4|25|10|220|0.2|orange|doux|veloute potiron
Taboulé|Plats|150|1 portion|170|3.5|21|7.5|2|2.5|10|0|15|0|0.8|15|20|150|0.4|vert|gluten|taboule
Salade composée|Plats|250|1 assiette|110|6|8|6|2|2|10|0.3|40|0.4|0.8|60|20|250|0.6|vert|oeuf|salade composee
Sandwich jambon beurre|Plats|200|1 sandwich|260|11|33|9|2.5|2|0|0.2|25|0.3|1|30|25|200|1||gluten,lactose,porc|sandwich
Sushi / maki|Plats|150|6 pièces|150|6|28|1.5|5|1|1|2|10|1|0.5|15|15|120|0.5||poisson,soja|sushi,maki,sushis
Ratatouille|Plats|200|1 portion|60|1.2|6|3.5|4.5|2|15|0|25|0|0.5|20|15|260|0.2|rouge,vert|doux|ratatouille
Hachis parmentier|Plats|300|1 portion|130|7|10|7|1.2|1.2|4|0.1|10|0.8|0.8|40|15|280|1.5||lactose,viande,doux|hachis
Poulet curry riz|Plats|350|1 assiette|140|9|15|4.5|1.5|1|2|0|8|0.1|0.6|15|20|200|0.7||lactose|curry
Eau|Boissons|250|1 verre|0|0|0|0|0|0|0|0|0|0|0|10|3|1|0|||eau
Café noir|Boissons|100|1 tasse|2|0.1|0.3|0|0|0|0|0|0|0|0|2|7|90|0|||cafe,expresso
Thé|Boissons|200|1 tasse|1|0|0.2|0|0|0|0|0|5|0|0|0|1|10|0|||the,tisane,infusion
Jus d'orange pressé|Boissons|200|1 verre|45|0.7|9.5|0.2|9|0.2|40|0|25|0|0.1|10|10|170|0|orange||jus orange,jus
Soda|Boissons|330|1 canette|42|0|10.6|0|10.6|0|0|0|0|0|0|3|1|1|0|||coca,soda,limonade
Vin rouge|Boissons|125|1 verre|85|0.1|0.3|0|0.2|0|0|0|1|0|0.4|8|10|110|0.1|||vin
Gingembre frais|Épices|5|1 morceau|80|1.8|15|0.8|1.7|2|5|0|11|0|0.6|16|43|415|0.3|||gingembre
Bouillon de légumes|Plats|250|1 bol|5|0.3|0.6|0.1|0.3|0|0|0|1|0|0.1|5|2|40|0|||bouillon
`

const KEYS: NutrientKey[] = ['kcal', 'prot', 'gluc', 'lip', 'sucres', 'fibres', 'vitC', 'vitD', 'vitB9', 'vitB12', 'fer', 'calcium', 'magnesium', 'potassium', 'zinc']

export const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

const LOCAL: Food[] = RAW.trim()
  .split('\n')
  .map((line) => {
    const c = line.split('|')
    const per100: Nutrients = {}
    KEYS.forEach((k, i) => {
      const v = c[4 + i]
      if (v !== undefined && v !== '') per100[k] = Number(v)
    })
    return {
      id: 'ciq-' + slug(c[0]),
      name: c[0],
      cat: c[1],
      portion: Number(c[2]),
      portionLabel: c[3],
      per100,
      colors: c[19] ? c[19].split(',') : [],
      tags: c[20] ? c[20].split(',') : [],
      aliases: c[21] ? c[21].split(',') : [],
      source: 'ciqual' as const,
    }
  })

const localNames = new Set(LOCAL.map((f) => slug(f.name)))
/** Aliments courants intégrés, puis (chargée en arrière-plan) la table CIQUAL complète de l'ANSES */
export const FOODS: Food[] = [...LOCAL]
export const isCommon = (f: Food) => localNames.has(slug(f.name))

const TAG_RULES: [string, RegExp][] = [
  ['viande', /\b(viande|poulet|boeuf|bœuf|porc|veau|agneau|dinde|canard|jambon|lapin|mouton|saucisse|saucisson|lard|steak|merguez|chipolata|pintade|oie|caille|foie|rillettes|pâté|chorizo|bacon)/i],
  ['porc', /\b(porc|jambon|lard|lardons|saucisson|chorizo|rillettes|andouill|bacon|chipolata|boudin)/i],
  ['poisson', /\b(poisson|saumon|thon|cabillaud|colin|merlu|sardine|maquereau|truite|sole|bar|dorade|hareng|anchois|lieu|églefin|flétan|surimi)/i],
  ['crustaces', /\b(crevette|crabe|homard|langoust|écrevisse|crustacé)/i],
  ['lactose', /\b(lait|fromage|yaourt|yogourt|crème|beurre|emmental|comté|camembert|mozzarella|brie|feta|chèvre|roquefort|raclette|gruyère|fromage blanc|petit-suisse|béchamel|glace)/i],
  ['gluten', /\b(blé|pain|pâtes|farine|biscuit|gâteau|semoule|couscous|viennoiserie|croissant|pizza|brioche|crêpe|tarte|quiche|seigle|orge|boulgour|chapelure|biscotte|cake|muffin|gaufre)/i],
  ['oeuf', /\b(œuf|oeuf|omelette|mayonnaise)/i],
  ['arachide', /\b(arachide|cacahu)/i],
  ['fruits-a-coque', /\b(noix|amande|noisette|pistache|cajou|macadamia|pécan)/i],
  ['soja', /\b(soja|tofu|tempeh|edamame)/i],
]
const COLOR_RULES: [string, RegExp][] = [
  ['rouge', /tomate|fraise|framboise|cerise|poivron rouge|radis|betterave|pastèque|grenade|groseille/i],
  ['orange', /carotte|orange|abricot|mangue|potiron|courge|patate douce|melon|mandarine|clémentine|pêche/i],
  ['jaune', /banane|ananas|citron|maïs|poivron jaune|pamplemousse/i],
  ['violet', /aubergine|myrtille|raisin noir|prune|chou rouge|cassis|mûre|figue/i],
  ['blanc', /chou-fleur|champignon|navet|panais|oignon|ail|poireau|endive|céleri/i],
]

let loading: Promise<number> | undefined
/** Charge les ~3 200 aliments CIQUAL (fichier séparé, mis en cache hors-ligne) */
export function loadFullFoods() {
  loading ??= import('./ciqual-full.json').then((m) => {
    const d = (m.default ?? m) as { k: NutrientKey[]; g: string[]; f: (string | number | null)[][] }
    let n = 0
    for (const row of d.f) {
      const name = row[0] as string
      if (localNames.has(slug(name))) continue
      const cat = d.g[row[1] as number]
      const per100: Nutrients = {}
      d.k.forEach((k, i) => { const v = row[3 + i]; if (v !== null && v !== undefined) per100[k] = v as number })
      const tags = TAG_RULES.filter(([, re]) => re.test(name) || (re.source.includes('viande') && /viande|charcut/.test(cat))).map(([t]) => t)
      if (/poisson|mollusques/.test(cat) && !tags.includes('poisson')) tags.push('poisson')
      if (/laitiers|fromages|crèmes|beurres|^laits/.test(cat) && !tags.includes('lactose')) tags.push('lactose')
      const fv = (cat === 'fruits' || cat === 'légumes') && !/jus|sirop|confit|séché|chips/i.test(name)
      const colors = fv ? [COLOR_RULES.find(([, re]) => re.test(name))?.[0] ?? 'vert'] : []
      const portion = row[2] as number
      FOODS.push({ id: 'ciq-' + slug(name), name, cat, per100, portion, portionLabel: `${portion} g`, tags, colors, source: 'ciqual' })
      n++
    }
    return n
  }).catch(() => 0)
  return loading
}

export const FOOD_CATS = Array.from(new Set(FOODS.map((f) => f.cat)))
