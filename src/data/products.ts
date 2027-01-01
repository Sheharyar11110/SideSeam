import type { Fabric, FitType, Slot, Worn } from '../components/Figure'

/** Photo helper. Ids starting with "u" are Unsplash, "p" are Pexels. */
export function photo(id: string, w = 800, ratio?: number) {
  const key = id.slice(1)
  const h = ratio ? `&h=${Math.round(w / ratio)}&fit=crop` : ''
  return id[0] === 'u'
    ? `https://images.unsplash.com/photo-${key}?auto=format&q=75&w=${w}${h}${ratio ? '&crop=faces,center' : ''}`
    : `https://images.pexels.com/photos/${key}/pexels-photo-${key}.jpeg?auto=compress&cs=tinysrgb&w=${w}${h}`
}

export type Category = 'tees' | 'sweats' | 'shirts' | 'knitwear' | 'jeans' | 'trousers' | 'skirts' | 'dresses' | 'outerwear' | 'shoes' | 'bags' | 'accessories'
export interface Colour { name: string; hex: string }
export interface Product {
  id: string; name: string; price: number; was?: number; cat: Category; for: ('women' | 'men')[]
  images: string[]; colours: Colour[]; sizes: string[]; slot: Slot; type: FitType; fabric: Fabric; accent?: string
  material: string; blurb: string; rating: number; reviews: number; isNew: boolean; best: boolean; tags: string[]
}

export const categories: Record<Category, { name: string; blurb: string; image: string; focus?: string }> = {
  tees: { name: 'T-shirts', blurb: 'Boxy, slub, heavy and long. Cotton that keeps its shape.', image: 'u1523381210434-271e8be1f52b' },
  sweats: { name: 'Hoodies & sweats', blurb: 'Loopback and brushed fleece for slow mornings and late trains.', image: 'u1578587018452-892bacefd3f2' },
  shirts: { name: 'Shirts', blurb: 'Poplin, chambray and flannel, cut to wear tucked or loose.', image: 'u1603252109303-2751441dd157' },
  knitwear: { name: 'Knitwear', blurb: 'Chunky ribs and Fair Isle, knitted to last more than one winter.', image: 'u1558769132-cb1aea458c5e' },
  jeans: { name: 'Jeans', blurb: 'Skinny to bootcut, from ice wash to washed black.', image: 'p4210863' },
  trousers: { name: 'Trousers', blurb: 'Chinos, joggers and wide legs for days denim sits out.', image: 'u1473966968600-fa801b869a1a' },
  skirts: { name: 'Skirts', blurb: 'Box pleats and midis with movement built in.', image: 'u1577900232427-18219b9166a0' },
  dresses: { name: 'Dresses', blurb: 'One piece, whole outfit. Denim shirt dresses to full gowns.', image: 'u1566174053879-31528523f8ae' },
  outerwear: { name: 'Jackets & coats', blurb: 'Bombers, truckers, biker leathers and proper wool coats.', image: 'u1551488831-00ddcb6c6bd3' },
  shoes: { name: 'Shoes', blurb: 'Court trainers, work boots and something to dance in.', image: 'u1603808033192-082d6919d3e1' },
  bags: { name: 'Bags', blurb: 'Backpacks, satchels and chain bags that carry the day.', image: 'u1594223274512-ad4803739b7c' },
  accessories: { name: 'Accessories', blurb: 'Caps, sunglasses, belts and the watch you forgot.', image: 'u1492707892479-7bc8d5a4ee93' },
}
export const catKeys = Object.keys(categories) as Category[]

const C: Record<string, string> = {
  Amber: '#e08a3c', Black: '#191a22', White: '#f8f8fa', Rosewood: '#cf7480', Bottle: '#1f6b60', Sky: '#9dbfdc', Sunbeam: '#f2c418', Marigold: '#ee7f1a', 'Grey marl': '#a9aeb8', Mustard: '#d9a11e', 'Dusty rose': '#c9a7a2', Chambray: '#4d6f93', Lilac: '#c4c3e6', 'Pale blue': '#c3d8ee', Oat: '#dccdb2', Taupe: '#9c8b76', Pine: '#3d6470', Cherry: '#c41f33', 'Washed black': '#2a303a', 'Ice blue': '#abc8e4', 'Mid blue': '#3f6699', 'Light blue': '#7fa6cf', Khaki: '#9d8a68', Blush: '#dba39b', Canary: '#f0b92a', Shell: '#e9d3d5', Scarlet: '#d3202e', 'Sea breeze': '#94b6d2', Plum: '#7a1f4a', Coral: '#ec8d80', Terracotta: '#b9633f', Indigo: '#27406e', Camel: '#b97f43', Olive: '#5f5b3a', Navy: '#1e2a4d', 'Pink wool': '#e6a29b', 'Heritage check': '#8f7355', Sand: '#dcb98f', Timber: '#7a5734', Espresso: '#3f2a20', Tan: '#b5682a', Slate: '#56708c', 'Candy pink': '#f0b3bb', Teal: '#14717f', Saddle: '#c8622f', Berry: '#a8545a', Gold: '#d9b06f', Champagne: '#d8c0a2', Walnut: '#a9713f', Chestnut: '#8d4a26', Ink: '#1b2048', Sunset: '#f28a1a', Garnet: '#7d1f35', Violet: '#7c86dc', Ochre: '#c6981a', Rose: '#f2b0c0', Pearl: '#cfd3dc',
}
export const colourHex = C
const S = { top: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], waist: ['26', '28', '30', '32', '34', '36'], shoe: ['37', '38', '39', '40', '41', '42', '43', '44'], one: ['One size'] }
const slotOf = (t: FitType): Slot => {
  if (['tee', 'longtee', 'sweat', 'hoodie', 'shirt', 'knit', 'poncho'].includes(t)) return 'top'
  if (['bomber', 'trucker', 'biker', 'coat', 'blazer', 'puffer', 'field'].includes(t)) return 'outer'
  if (['shirtdress', 'wrapdress', 'gown', 'minidress'].includes(t)) return 'dress'
  if (['trainer', 'boot', 'dress-shoe', 'loafer', 'heel'].includes(t)) return 'shoes'
  if (['handbag', 'crossbody', 'backpack'].includes(t)) return 'bag'
  if (['cap', 'beanie', 'fedora'].includes(t)) return 'hat'
  if (['round', 'square'].includes(t)) return 'eyewear'
  if (t === 'necklace') return 'neck'
  if (t === 'belt') return 'belt'
  if (t === 'watch') return 'wrist'
  return 'bottom'
}

/* name | price(/was) | category | w,m | photos | colours | fit[:fabric[:accent]] | material | blurb | flags+tags */
const rows = `
Amber Boxy Tee|38|tees|wm|p8148577 u1489987707025-afc232f7ea0f|Amber,White,Black,Bottle|tee|100% organic cotton, 220 gsm|A cropped, square cut with a close rib collar. It hangs away from the body and softens with every wash.|new best weekend summer
Midnight Heavy Tee|42|tees|m|p8532616 p1656684|Black,White,Navy|tee|100% combed cotton, 260 gsm|Dense enough to hold its line under a jacket, and black enough to stay that way.|best travel
Rosewood Long Tee|44|tees|wm|p9558699|Rosewood,Oat,Black|longtee|Cotton and modal, 190 gsm|Dropped shoulders and a longer body. Good over leggings or half tucked into jeans.|new weekend
Bottle Pocket Tee|36/48|tees|m|u1633966887768-64f9a867bdba|Bottle,Navy,White|tee|100% cotton, 200 gsm|Raglan sleeves, contrast stitching and one useful pocket.|weekend travel
Skyline Slub Tee|34|tees|w|u1564584217132-2271feaeb3c5|Sky,White,Blush|tee|Slub cotton, 150 gsm|Light, textured and a little uneven, the way good slub should be.|summer travel
Everyday White Tee|28|tees|wm|u1521572163474-6864f9cf17ab u1586790170083-2f9ceadc732d p6311652|White,Black,Grey marl|tee|100% organic cotton, 180 gsm|The one you buy three of. Side seams that stay at the side.|best essential travel
Sunbeam Tee|32|tees|m|p1018911|Sunbeam,White,Sky|tee|100% cotton, 180 gsm|Bright without being loud, and best with blue denim.|summer weekend
Record Shop Tee|36|tees|w|p2220316|White,Blush,Black|tee|Cotton jersey, 170 gsm|Soft enough to knot at the front and forget about.|weekend summer
Relaxed Black Tee|40|tees|w|p4066293|Black,White,Oat|tee|100% cotton, 240 gsm|Roomy sleeves and a high neck. Dresses up faster than you would expect.|essential work
Cloud Crewneck|68|sweats|wm|u1620799140408-edc6dcb6d633|White,Grey marl,Navy|sweat|Loopback cotton, 380 gsm|A clean sweatshirt with nothing printed on it.|essential weekend
Marigold Crewneck|72|sweats|w|u1578587018452-892bacefd3f2|Marigold,Bottle,White|sweat|Loopback cotton, 340 gsm|Our loudest sweatshirt, and the one people ask about.|new best weekend
Grey Marl Hoodie|78|sweats|w|p6311392 p6311387|Grey marl,Black,Blush|hoodie|Brushed fleece, 400 gsm|A double-lined hood and a pocket deep enough for cold hands.|best weekend travel
Mustard Hoodie|74|sweats|m|p1183266|Mustard,Black,Bottle|hoodie|Brushed fleece, 380 gsm|Warm colour, warm lining.|weekend
Dusty Rose Hoodie|59/79|sweats|m|u1564557287817-3785e38ec1f5|Dusty rose,Grey marl,Black|hoodie|Brushed fleece, 360 gsm|Faded from the start, so it only gets better.|weekend
Chalk Hoodie|76|sweats|wm|u1620799140188-3b2a02fd9a77|White,Sky,Black|hoodie|Organic cotton fleece, 380 gsm|Heavy drawcords, no logo, washes well.|new essential
Dotted Chambray Shirt|64|shirts|w|u1596755094514-f87e34085b2c|Chambray,White|shirt:dots:#dfe9f5|Cotton chambray|Small woven dots on soft blue. The sleeves roll and stay rolled.|work weekend
Lilac Oxford Shirt|72|shirts|m|u1588359348347-9bc6cbbb689e|Lilac,White,Pale blue|shirt|Oxford cotton|The office shirt that also works at a wedding.|best work wedding
Pale Blue Poplin Shirt|78|shirts|m|p1043474 u1620012253295-c15cc3e65df4|Pale blue,White,Black|shirt|Two-ply poplin|Crisp at nine, still decent at six.|work date interview wedding
Awning Stripe Shirt|69|shirts|w|p1462637|White,Oat|shirt:stripe:#5d86bd|Cotton and linen|Wide blue stripes borrowed from a beach awning.|new summer work
Yellow Check Flannel|66|shirts|m|u1607345366928-199ea26cfe3e|Navy,Bottle|shirt:check:#e0bd5a|Brushed cotton flannel|Wear it open over a tee, or buttoned when it turns cold.|weekend travel
Painter Stripe Shirt|54/72|shirts|w|p5886041|Oat,White|shirt:stripe:#a8704a|Washed cotton|Loose, earthy and slightly undone.|weekend
Fringe Poncho|88|knitwear|w|u1434389677669-e08b4cac3105|Oat,Taupe,Black|poncho:knit|Cotton and wool|An open knit with a hand-tied fringe. Throw it over anything.|weekend summer
Chunky Rib Knit|96|knitwear|w|u1631541909061-71e349d1f203|Taupe,Oat,Pine|knit:knit|70% wool, 30% recycled nylon|Thick ribs, wide sleeves and very little need for a coat.|new best
Fair Isle Jumper|112|knitwear|wm|u1611911813383-67769b37a149|Pine,Oat|knit:knit:#f0eadc|100% lambswool|Traditional bands in sea colours.|gift
Cherry V-Neck Knit|84|knitwear|m|p845434|Cherry,Navy,Grey marl|knit|Fine merino|Light enough for layering and red enough for the photo.|work date gift
Washed Black Bootcut Jean|98|jeans|wm|u1624378439575-d8705ad7ae80|Washed black,Mid blue|bootcut:denim|99% cotton, 1% elastane|A straight thigh and a gentle kick at the hem.|new best work
Ice Wash Skinny Jean|84|jeans|w|u1584370848010-d7fe6bc767ec|Ice blue,Washed black|skinny:denim|Stretch denim, 11 oz|Pale, close and stretchy where it counts.|summer
Mid-Blue Slim Jean|92|jeans|m|u1555689502-c4b22d76c56f|Mid blue,Washed black,Light blue|straight:denim|Organic denim, 12.5 oz|Faded at the thigh and slim through the leg.|best weekend travel
High-Rise Straight Jean|94|jeans|w|u1475178626620-a4d074967452|Light blue,Mid blue,White|straight:denim|Organic denim, 12 oz|Sits at the waist and falls straight.|best essential weekend
Denim Cut-Off Short|48/62|jeans|w|u1591195853828-11db59a44f6b|Ice blue,Mid blue,White|shorts:denim|100% cotton denim|Turned hems, worn edges and a proper high rise.|summer
Khaki Tapered Chino|76|trousers|m|u1473966968600-fa801b869a1a|Khaki,Navy,Olive|chino|Cotton twill with stretch|Tapers to the ankle so your shoes get seen.|best work travel interview
Blush Cuffed Trouser|82|trousers|w|u1594633312681-425c7b97ccd1|Blush,Black,Oat|jogger|Fluid viscose twill|A soft trouser with an elastic cuff. Takes heels or trainers.|work date
Pinstripe Palazzo|118|trousers|w|u1509631179647-0177331693ae|Black,Navy|wide:pinstripe:#ffffff|Viscose crepe|Wide legs that move before you do.|new best date wedding
Tartan Trouser|88|trousers|w|p1895943|Pine,Cherry|chino:check:#e5b04c|Wool blend|Green and amber tartan with a clean front.|weekend
Canary Jogger|64|trousers|w|u1515886657613-9f3515b0c78f|Canary,Grey marl,Black|jogger|Heavy loopback cotton|Full volume, full yellow.|new weekend
Box-Pleat Mini Skirt|58|skirts|w|u1583496661160-fb5886a0aaaa|Black,Navy,Cherry|mini:pleat|Ponte jersey|Deep pleats, no fuss and room to walk.|best work date
Pleated Midi Skirt|86|skirts|w|u1577900232427-18219b9166a0|Shell,Black,Bottle|midi:pleat|Recycled satin|Fine pleats that catch the light.|new summer wedding date
Denim Shirt Dress|96|dresses|w|u1591369822096-ffd140ec948f|Chambray,Washed black|shirtdress:denim|Soft-washed denim|Buttons all the way down and a waist that behaves.|best weekend work
Scarlet Print Dress|108|dresses|w|u1572804013309-59a88b7e92f1|Scarlet,Bottle|shirtdress:floral:#f7c9b8|Cotton poplin|A belted tea dress with a small scattered print.|new summer wedding
Cathedral Gown|240|dresses|w|u1595777457583-95e059d581b8|Scarlet,Navy,Black|gown|Silk-touch satin|Yards of skirt. Stand near a staircase.|wedding evening
Sea-Breeze Wrap Dress|124|dresses|w|u1539008835657-9e8e9680c956|Sea breeze,Coral,Black|wrapdress|Washed viscose|Ties at the waist and opens as you walk.|best summer wedding date
Plum Corduroy Dress|88/116|dresses|w|u1585487000160-6ebcfceb0d03|Plum,Bottle|shirtdress|Fine needlecord|A winter dress that wants tights and boots.|work
Coral Maxi Dress|132|dresses|w|u1596783074918-c84cb06531ca|Coral,Sky|wrapdress|Crinkled viscose|Fluid, floor-skimming and easy to pack.|summer wedding travel
Porch Mini Dress|92|dresses|w|u1515372039744-b8f02a3ae446|White,Blush|minidress|Cotton voile|Off the shoulder, lined and breezy.|summer date
Scarlet Drape Dress|228|dresses|w|u1612336307429-8a898d10e223|Scarlet,Black|gown|Stretch crepe|A high neck, one long drape and a train that follows you out.|new best evening wedding date
Sunset Slip Maxi|148|dresses|w|u1562137369-1a1a0bc66744|Sunset,Black|gown|Washed satin|Thin straps and a lot of floating fabric. Made for warm evenings.|new summer evening wedding
Violet Pleated Gown|236|dresses|w|p1375736|Violet,Black|gown:pleat|Pleated chiffon|Fine pleats that open as you walk. Wear it under something dramatic.|new evening wedding
Plum Off-Shoulder Dress|164|dresses|w|u1566174053879-31528523f8ae|Plum,Black|minidress|Heavy ponte jersey|A clean neckline that leaves room for the earrings.|new best evening date
Garnet Tulle Gown|320|dresses|w|u1568252542512-9fe8fe9c87bb|Garnet|gown:dots:#d98a98|Embroidered tulle|Layers of tulle scattered with tiny rosettes.|new evening wedding
Ochre Rib Knit Dress|118|dresses|w|p1055691|Ochre,Black|wrapdress:knit|Merino rib|Close, warm and long in the sleeve. Best with ankle boots.|new work date
Pearl Pencil Dress|134|dresses|w|u1617922001439-4a2e6562f328|Pearl,Navy|shirtdress|Textured tweed|Neat through the waist, with a hat optional but recommended.|work wedding
Ruffle Shoulder Dress|152|dresses|w|p2065195|Rose,Black|minidress|Structured scuba crepe|One sculpted ruffle and nothing else to distract from it.|new date evening
Polka Tie Blouse|74|shirts|w|p1021693|Navy,White|shirt:dots:#ffffff|Silk-touch viscose|Full sleeves, small dots and a loose tie at the neck.|new work date
Terracotta Bomber|138|outerwear|wm|u1591047139829-d91aecb6caea|Terracotta,Olive,Black|bomber|Recycled nylon|A light bomber with ribbed trims. It folds down to nothing.|new best travel weekend
Cord-Collar Denim Jacket|146|outerwear|wm|u1611312449408-fcece27cdbb7|Indigo,Washed black|trucker:denim:#a8742e|Raw selvedge denim, 13 oz|Dark denim, orange thread and a corduroy collar.|best weekend gift
Classic Biker Jacket|320|outerwear|m|p1124468 u1551028719-00167b16eac5|Black,Espresso|biker:leather|Full-grain lambskin|Heavy zips and soft leather. It will outlive the bike.|best date evening
Camel Wrap Coat|268|outerwear|w|u1539533018447-63fcce2678e3|Camel,Black,Navy|coat|80% wool, 20% recycled polyester|A long wool coat that ties shut and covers everything.|new work interview
Field Jacket|158|outerwear|w|u1544022613-e87ca75a784a|Olive,Navy|field|Waxed cotton|Four pockets, a drawn waist and a good attitude to rain.|travel weekend
Powder Blue Coat|285|outerwear|w|u1539109136881-3be0616acf4b|Sea breeze,Camel|coat|Italian wool blend|Long, pale and made to be noticed.|work evening
Quilted Navy Jacket|142/178|outerwear|m|u1548126032-079a0fb0099d|Navy,Olive|puffer|Recycled shell and fill|Warmth without the bulk, good over a hoodie.|travel weekend
Pink Longline Coat|248|outerwear|w|p2043590|Pink wool,Camel|coat|Boiled wool|The one that makes January bearable.|new date
Heritage Check Blazer|226|outerwear|m|p3755706|Heritage check,Navy|blazer:check:#4a3526|Wool tweed|Half-lined, soft in the shoulder.|work wedding interview
Taupe Moto Jacket|298|outerwear|m|u1487222477894-8943e31ef7b2|Taupe,Black|biker:leather|Waxed lambskin|The biker, calmed down.|date evening
Denim Puffer|176|outerwear|m|p6764007|Indigo,Black|puffer:denim|Denim shell, recycled fill|A puffer that thinks it is a jean jacket.|new weekend
Sand Court Trainer|92|shoes|wm|u1603808033192-082d6919d3e1|Sand,White|trainer::#f7f5ef|Suede and leather|Low, clean and easy with everything.|best essential weekend travel
Timber Boot|168|shoes|m|u1605812860427-4024433a70fd|Timber,Black|boot|Waxed nubuck|A lugged sole and a padded collar for real weather.|travel weekend
Espresso Lace Boot|185|shoes|m|u1608256246200-53e635b5b65f|Espresso,Black|boot|Full-grain leather|Slim enough for a suit, tough enough for the walk there.|best work date
Double Monk Shoe|210|shoes|m|u1533867617858-e7b97e060509|Espresso,Tan|dress-shoe|Burnished calf|Two buckles, no laces and no excuses.|wedding work interview
Tan Cap-Toe Derby|195|shoes|m|p298863|Tan,Black|dress-shoe|Hand-finished calf|Warm tan that deepens over the years.|wedding work interview
Mesh Runner|84/110|shoes|wm|p1464625|White,Black|trainer|Recycled knit mesh|Light as a sock and grippy when wet.|new travel
Weekend Driver|118|shoes|m|p267320|Slate,Navy,Cherry|loafer|Embossed suede|A soft driving shoe with a metal bit.|summer weekend
Garden Party Heel|128|shoes|w|u1543163521-1bf539c55dd2|Teal,Scarlet|heel:floral:#f0786a|Printed satin|Hand-painted flowers on a slim heel.|wedding evening date
Commuter Backpack|98|bags|wm|u1553062407-98eeb64c6a62|Navy,Black|backpack|Recycled canvas|Padded for a 15-inch laptop and quiet about it.|best work travel gift
Chevron Chain Bag|112|bags|w|u1566150905458-1bf1fc113f0d|Candy pink,Black|crossbody::#c9ccd6|Smooth leather|Small, pink and cheerful.|new date evening gift
Teal Top-Handle Bag|148|bags|w|u1594223274512-ad4803739b7c|Teal,Cherry,Black|handbag|Pebbled leather|A structured bag with a brass clasp and room for the day.|best work gift
Saddle Messenger|164|bags|wm|p1152077|Saddle,Espresso|crossbody::#2b1f1c|Vegetable-tanned leather|Two straps, two rings and decades of use.|work travel gift
Berry Leather Backpack|188|bags|w|u1622560480605-d83c853bc5c3|Berry,Black|backpack|Oiled leather|Rich colour and a front pocket that is actually reachable.|new travel
Mini Satchel|96|bags|w|p1204464|Black,Teal|handbag|Polished leather|A school satchel, shrunk.|work date
Olive Rucksack|124|bags|m|p2081199|Olive,Black|backpack|Waxed canvas and leather|Side pockets, a storm flap and no dangling straps.|travel
Round Wire Sunglasses|86|accessories|wm|u1511499767150-a48a237f0083|Gold,Black|round::#2f5a50|Steel and green glass|Thin gold frames with bottle-green lenses.|best summer gift
Champagne Sunglasses|78|accessories|w|u1577803645773-f96470509666|Champagne,Black|round::#8a5a34|Bio-acetate|Clear frames, warm lenses.|summer travel
Walnut Sunglasses|94|accessories|m|p1362558|Walnut,Black|square::#3d7fb0|Walnut veneer|Each pair has its own grain.|summer gift
Blank Trucker Cap|28|accessories|wm|u1588850561407-ed78c282e89b u1622445275576-721325763afe|White,Black,Navy|cap|Cotton and mesh|Nothing on it. That is the point.|essential summer
Washed Indigo Cap|32|accessories|wm|u1521369909029-2afed882baee|Slate,Black|cap:denim|Washed canvas|Already broken in.|weekend
Sundae Cap|34|accessories|wm|u1575428652377-a2d80e2277fc|Sand,Navy|cap|Cotton twill|An embroidered ice cream, for morale.|new summer gift
Fisherman Beanie|26|accessories|wm|u1576871337632-b9aef4c17ab9|Blush,Black,Sunbeam,Bottle|beanie:knit|Recycled wool|A short, chunky rib that sits above the ear.|best gift
Slate Fedora|72|accessories|w|u1514327605112-b887c0e61c0a|Slate,Camel|fedora|Wool felt|A wide brim with a dark band.|date evening
Slim Rose Watch|145|accessories|wm|u1524592094714-0f0654e20314|Taupe,Black|watch|Steel case, leather strap|A plain dial that tells you one thing well.|gift work
Chestnut Belt|48|accessories|m|u1624222247344-550fb60583dc|Chestnut,Black|belt|Bridle leather|One piece of leather and one buckle.|work interview gift
Pearl Drop Necklace|64|accessories|w|u1611085583191-a3b181a88401|Gold|necklace|Gold vermeil, freshwater pearl|One small pearl on a fine chain.|gift wedding evening`

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')

export const products: Product[] = rows.trim().split('\n').map((line, i) => {
  const [name, price, cat, who, imgs, cols, fit, material, blurb, flags] = line.split('|')
  const [now, was] = price.split('/').map(Number)
  const [type, fabric, accent] = fit.split(':') as [FitType, Fabric?, string?]
  const tags = flags.split(' ')
  const c = cat as Category
  const waist = c === 'jeans' || c === 'trousers' || c === 'skirts'
  return {
    id: slug(name), name, price: now, was, cat: c,
    for: who === 'wm' ? ['women', 'men'] : [who === 'w' ? 'women' : 'men'],
    images: imgs.split(' '), colours: cols.split(',').map((n) => ({ name: n, hex: C[n] })),
    sizes: c === 'shoes' ? S.shoe : c === 'bags' || c === 'accessories' ? S.one : waist ? S.waist : S.top,
    slot: slotOf(type), type, fabric: fabric || 'plain', accent, material, blurb,
    rating: +(4.2 + ((i * 7) % 8) / 10).toFixed(1), reviews: 24 + ((i * 53) % 310),
    isNew: tags.includes('new'), best: tags.includes('best'), tags,
  }
})

const byId = new Map(products.map((p) => [p.id, p]))
export const getProduct = (id?: string) => (id ? byId.get(id) : undefined)
export const pick = (...ids: string[]) => ids.map((id) => byId.get(id)).filter((p): p is Product => !!p)
export const wornFrom = (p: Product, colour?: string): Worn => ({
  type: p.type, color: p.colours.find((c) => c.name === colour)?.hex ?? p.colours[0].hex, fabric: p.fabric, accent: p.accent,
})
export function related(p: Product, n = 4) {
  return products.filter((q) => q.id !== p.id && q.cat === p.cat)
    .sort((a, b) => b.for.filter((f) => p.for.includes(f)).length - a.for.filter((f) => p.for.includes(f)).length).slice(0, n)
}
/** Pieces from other slots that share an occasion with this one. */
export function pairsWith(p: Product, n = 3) {
  const need: Slot[] = p.slot === 'top' ? ['bottom', 'shoes', 'outer'] : p.slot === 'bottom' ? ['top', 'shoes', 'outer'] : p.slot === 'outer' ? ['top', 'bottom', 'shoes'] : p.slot === 'dress' ? ['shoes', 'bag', 'outer'] : p.slot === 'shoes' ? ['bottom', 'top', 'outer'] : ['top', 'bottom', 'outer']
  const score = (q: Product) => q.tags.filter((t) => p.tags.includes(t)).length + (q.best ? 0.5 : 0)
  return need.slice(0, n).flatMap((s) => products.filter((q) => q.slot === s && q.for.some((f) => p.for.includes(f))).sort((a, b) => score(b) - score(a)).slice(0, 1))
}
export const money = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n)
