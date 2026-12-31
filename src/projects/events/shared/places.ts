// Places: ONE row per town the events come from, read by the crawler
// (scripts/events/areas.ts: town -> area) and by the page (towns.ts: area of a
// hand-added event, distance.ts: minutes from Rovereto, zones.ts: Trentino
// zone, travel.ts: "≈ 1 h da Trento"). Adding a town = one row here.
//
// - `aka`: other spellings of the same town (German name, short form); every
//   lookup reads them like `name`. Accents and case never matter (each reader
//   folds them), so 'Salo' and 'Salò' are one row.
// - `area`: required; the crawler's city map wins over the adapter's own area,
//   except on a `sourceArea` row (a name shared by several regions, like the
//   lake): there the crawler keeps the source's area and `area` only serves
//   the page (a hand-added event's area). 'Castelnuovo' is one too: a Verona
//   source may shorten Castelnuovo del Garda to it.
// - `zone`: Trentino only, the page's Zone filter (zones.ts). A Trentino town
//   without one falls in "Altro Trentino".
// - `rovereto`: rough driving minutes from Rovereto, hand-estimated (not
//   routed): "close" or "a trip". No figure = never "near" and no limit matches.
// - `trento`: driving minutes from Trento for the travel hint, estimated by
//   hand (A22 / SS47 / SS12), NOT checked against a routing service. Only on
//   rows that also have `rovereto`; the hint rounds that one to 5 minutes.
//   A town with no reliable figure is left out on purpose: no hint beats a
//   wrong one. Trento and Rovereto themselves have none.
//
// Pure data, no imports except ./vocabulary.ts (the crawler runs it in Node).
import type { AreaId } from './vocabulary.ts'

/** The page's Trentino zones (labels and the rest of the list: zones.ts). */
export type TrentinoZone = 'trento' | 'rovereto' | 'sud' | 'trento-dintorni' | 'valsugana' | 'valli-nord' | 'giudicarie'

export interface Place {
  name: string
  aka?: readonly string[]
  area: AreaId
  /** The crawler keeps the adapter's area for this name (see above). */
  sourceArea?: true
  zone?: TrentinoZone
  rovereto?: number
  trento?: number
}

export const PLACES: readonly Place[] = [
  // trentino / trento
  { name: 'Trento', area: 'trentino', zone: 'trento', rovereto: 25 },
  { name: 'Mattarello', area: 'trentino', zone: 'trento', rovereto: 20, trento: 10 },
  { name: 'Povo', area: 'trentino', zone: 'trento' },
  { name: 'Gardolo', area: 'trentino', zone: 'trento' },
  { name: 'Meano', area: 'trentino', zone: 'trento' },
  // trentino / rovereto
  { name: 'Rovereto', area: 'trentino', zone: 'rovereto', rovereto: 0 },
  // trentino / sud
  { name: 'Riva del Garda', area: 'trentino', zone: 'sud', rovereto: 30, trento: 40 },
  { name: 'Arco', area: 'trentino', zone: 'sud', rovereto: 30, trento: 40 },
  { name: 'Nago-Torbole', aka: ['Torbole'], area: 'trentino', zone: 'sud', rovereto: 25, trento: 45 },
  { name: 'Ala', area: 'trentino', zone: 'sud', rovereto: 20, trento: 45 },
  { name: 'Avio', area: 'trentino', zone: 'sud', rovereto: 25, trento: 50 },
  { name: 'Ledro', area: 'trentino', zone: 'sud', rovereto: 45, trento: 55 },
  { name: 'Tenno', area: 'trentino', zone: 'sud', rovereto: 40, trento: 45 },
  { name: 'Mori', area: 'trentino', zone: 'sud', rovereto: 12, trento: 35 },
  { name: 'Brentonico', area: 'trentino', zone: 'sud', rovereto: 25, trento: 50 },
  { name: 'Castione di Brentonico', area: 'trentino', zone: 'sud', rovereto: 25, trento: 50 },
  { name: 'Villa Lagarina', area: 'trentino', zone: 'sud', rovereto: 8 },
  { name: 'Isera', area: 'trentino', zone: 'sud', rovereto: 8 },
  { name: 'Pomarolo', area: 'trentino', zone: 'sud', rovereto: 12 },
  { name: 'Besenello', area: 'trentino', zone: 'sud', rovereto: 12 },
  { name: 'Calliano', area: 'trentino', zone: 'sud', rovereto: 12 },
  { name: 'Aldeno', area: 'trentino', zone: 'sud', rovereto: 20 },
  { name: 'Folgaria', area: 'trentino', zone: 'sud', rovereto: 35 },
  { name: 'Lavarone', area: 'trentino', zone: 'sud', rovereto: 45 },
  { name: 'Volano', area: 'trentino', zone: 'sud' },
  { name: 'Vallarsa', area: 'trentino', zone: 'sud', rovereto: 30 },
  { name: 'Nomi', area: 'trentino', zone: 'sud' },
  { name: 'Dro', area: 'trentino', zone: 'sud', rovereto: 32 },
  { name: 'Drena', area: 'trentino', zone: 'sud' },
  { name: 'Lago di Garda', area: 'trentino', sourceArea: true, zone: 'sud' },
  // trentino / trento-dintorni
  { name: 'Pergine Valsugana', aka: ['Pergine'], area: 'trentino', zone: 'trento-dintorni', rovereto: 40, trento: 20 },
  { name: 'Vallelaghi', area: 'trentino', zone: 'trento-dintorni', rovereto: 35 },
  { name: 'Madruzzo', area: 'trentino', zone: 'trento-dintorni', rovereto: 35 },
  { name: 'Vezzano', area: 'trentino', zone: 'trento-dintorni', rovereto: 35 },
  { name: 'Cavedine', area: 'trentino', zone: 'trento-dintorni', rovereto: 40 },
  { name: 'Garniga Terme', aka: ['Garniga'], area: 'trentino', zone: 'trento-dintorni', rovereto: 35 },
  { name: 'Zambana', area: 'trentino', zone: 'trento-dintorni', rovereto: 35 },
  { name: 'Terlago', area: 'trentino', zone: 'trento-dintorni' },
  { name: 'Lavis', area: 'trentino', zone: 'trento-dintorni', rovereto: 40, trento: 15 },
  { name: 'Mezzolombardo', area: 'trentino', zone: 'trento-dintorni', rovereto: 40, trento: 25 },
  { name: "San Michele all'Adige", area: 'trentino', zone: 'trento-dintorni', rovereto: 40 },
  { name: 'Cembra Lisignago', area: 'trentino', zone: 'trento-dintorni', rovereto: 55 },
  { name: 'Segonzano', area: 'trentino', zone: 'trento-dintorni' },
  { name: 'Faedo', area: 'trentino', zone: 'trento-dintorni' },
  { name: 'Giovo', area: 'trentino', zone: 'trento-dintorni' },
  { name: 'Albiano', area: 'trentino', zone: 'trento-dintorni' },
  { name: 'Valfloriana', area: 'trentino', zone: 'trento-dintorni', rovereto: 65 },
  { name: 'Grumo', area: 'trentino', zone: 'trento-dintorni' },
  { name: 'Bedollo', area: 'trentino', zone: 'trento-dintorni', rovereto: 55 },
  { name: 'Baselga di Piné', area: 'trentino', zone: 'trento-dintorni', rovereto: 50 },
  { name: "Sant'Orsola Terme", area: 'trentino', zone: 'trento-dintorni', rovereto: 55 },
  { name: 'Palù del Fersina', area: 'trentino', zone: 'trento-dintorni', rovereto: 60 },
  { name: 'Frassilongo', area: 'trentino', zone: 'trento-dintorni', rovereto: 55 },
  { name: 'Altopiano della Vigolana', area: 'trentino', zone: 'trento-dintorni', rovereto: 40 },
  { name: 'Civezzano', area: 'trentino', zone: 'trento-dintorni', rovereto: 40 },
  { name: 'Fornace', area: 'trentino', zone: 'trento-dintorni', rovereto: 40 },
  // trentino / valsugana
  { name: 'Levico Terme', area: 'trentino', zone: 'valsugana', rovereto: 45, trento: 30 },
  { name: 'Caldonazzo', area: 'trentino', zone: 'valsugana', rovereto: 45, trento: 25 },
  { name: 'Borgo Valsugana', area: 'trentino', zone: 'valsugana', rovereto: 60 },
  { name: 'Grigno', area: 'trentino', zone: 'valsugana' },
  { name: 'Roncegno Terme', area: 'trentino', zone: 'valsugana', rovereto: 55 },
  { name: 'Telve', area: 'trentino', zone: 'valsugana', rovereto: 65 },
  { name: 'Castelnuovo', area: 'trentino', sourceArea: true, zone: 'valsugana', rovereto: 65 },
  { name: 'Castel Ivano', area: 'trentino', zone: 'valsugana', rovereto: 65 },
  { name: 'Spera', area: 'trentino', zone: 'valsugana', rovereto: 70 },
  { name: 'Pieve Tesino', area: 'trentino', zone: 'valsugana', rovereto: 75 },
  { name: 'Vignola-Falesina', area: 'trentino', zone: 'valsugana' },
  { name: 'Carzano', area: 'trentino', zone: 'valsugana', rovereto: 60 },
  // trentino / valli-nord
  { name: 'Cles', area: 'trentino', zone: 'valli-nord', rovereto: 60, trento: 45 },
  { name: 'Revo', area: 'trentino', zone: 'valli-nord', rovereto: 75 },
  { name: "Ville d'Anaunia", area: 'trentino', zone: 'valli-nord', rovereto: 55 },
  { name: 'Predaia', area: 'trentino', zone: 'valli-nord', rovereto: 55 },
  { name: 'Denno', area: 'trentino', zone: 'valli-nord', rovereto: 50 },
  { name: 'Campodenno', area: 'trentino', zone: 'valli-nord', rovereto: 55 },
  { name: 'Cloz', area: 'trentino', zone: 'valli-nord' },
  { name: 'Dimaro Folgarida', aka: ['Dimaro'], area: 'trentino', zone: 'valli-nord' },
  { name: 'Malè', area: 'trentino', zone: 'valli-nord' },
  { name: 'Giustino', area: 'trentino', zone: 'valli-nord' },
  { name: 'Tre Ville', area: 'trentino', zone: 'valli-nord' },
  { name: 'Tesero', area: 'trentino', zone: 'valli-nord', rovereto: 65 },
  { name: 'Predazzo', area: 'trentino', zone: 'valli-nord', rovereto: 80 },
  { name: 'Cavalese', area: 'trentino', zone: 'valli-nord' },
  { name: 'Primiero San Martino di Castrozza', area: 'trentino', zone: 'valli-nord', rovereto: 80 },
  { name: 'Canazei', area: 'trentino', zone: 'valli-nord' },
  { name: 'Moena', area: 'trentino', zone: 'valli-nord' },
  // trentino / giudicarie
  { name: 'Tione di Trento', area: 'trentino', zone: 'giudicarie', rovereto: 65 },
  { name: 'Pinzolo', area: 'trentino', zone: 'giudicarie', rovereto: 85 },
  { name: 'Bondone', area: 'trentino', zone: 'giudicarie', rovereto: 65 },
  { name: 'Storo', area: 'trentino', zone: 'giudicarie' },
  { name: 'Borgo Chiese', area: 'trentino', zone: 'giudicarie' },
  { name: 'Sella Giudicarie', area: 'trentino', zone: 'giudicarie', rovereto: 70 },
  { name: 'Spiazzo', area: 'trentino', zone: 'giudicarie', rovereto: 70 },
  { name: 'Pieve di Bono-Prezzo', area: 'trentino', zone: 'giudicarie' },
  { name: 'Pelugo', area: 'trentino', zone: 'giudicarie' },
  { name: 'Caderzone', area: 'trentino', zone: 'giudicarie' },
  { name: 'Comano Terme', area: 'trentino', zone: 'giudicarie' },
  { name: 'Bleggio Superiore', area: 'trentino', zone: 'giudicarie', rovereto: 50 },
  { name: 'Fiavè', area: 'trentino', zone: 'giudicarie', rovereto: 55 },
  { name: 'San Lorenzo Dorsino', area: 'trentino', zone: 'giudicarie', rovereto: 55 },
  { name: 'Porte', area: 'trentino', zone: 'giudicarie' },
  { name: 'Bondone-Casa Sociale di Baitoni', area: 'trentino', zone: 'giudicarie' },
  // trentino
  { name: 'Trentino', area: 'trentino' },
  { name: 'Dare', area: 'trentino', rovereto: 60 },
  { name: 'Ronzone', area: 'trentino', rovereto: 60 },
  { name: 'Viote del Monte Bondone', area: 'trentino', rovereto: 50 },
  // alto-adige
  { name: 'Bolzano', aka: ['Bozen'], area: 'alto-adige', rovereto: 70, trento: 45 },
  { name: 'Merano', aka: ['Meran'], area: 'alto-adige', rovereto: 100, trento: 75 },
  { name: 'Bressanone', aka: ['Brixen'], area: 'alto-adige', rovereto: 105, trento: 85 },
  { name: 'Brunico', aka: ['Bruneck'], area: 'alto-adige', rovereto: 140 },
  { name: 'Laives', aka: ['Leifers'], area: 'alto-adige', rovereto: 65, trento: 40 },
  {
    name: 'Appiano sulla Strada del Vino',
    aka: ['Eppan an der Weinstraße', 'Appiano'],
    area: 'alto-adige',
    rovereto: 75,
  },
  {
    name: 'Caldaro sulla Strada del Vino',
    aka: ['Kaltern an der Weinstraße', 'Caldaro'],
    area: 'alto-adige',
    rovereto: 70,
  },
  { name: 'Lana', area: 'alto-adige' },
  { name: 'Vipiteno', aka: ['Sterzing'], area: 'alto-adige', rovereto: 125 },
  { name: 'Chiusa', aka: ['Klausen'], area: 'alto-adige' },
  { name: 'Egna', aka: ['Neumarkt'], area: 'alto-adige', rovereto: 50, trento: 30 },
  { name: 'Silandro', aka: ['Schlanders'], area: 'alto-adige' },
  { name: 'Naturno', aka: ['Naturns'], area: 'alto-adige' },
  { name: 'Renon', aka: ['Ritten'], area: 'alto-adige' },
  { name: 'Dobbiaco', aka: ['Toblach'], area: 'alto-adige' },
  { name: 'San Candido', aka: ['Innichen'], area: 'alto-adige' },
  { name: 'Varna', aka: ['Vahrn'], area: 'alto-adige' },
  { name: 'Scena', aka: ['Schenna'], area: 'alto-adige' },
  { name: 'Tirolo', aka: ['Dorf Tirol'], area: 'alto-adige' },
  { name: 'Marlengo', aka: ['Marling'], area: 'alto-adige' },
  { name: 'Lagundo', aka: ['Algund'], area: 'alto-adige' },
  { name: 'Postal', aka: ['Burgstall'], area: 'alto-adige' },
  { name: 'Cermes', aka: ['Tscherms'], area: 'alto-adige' },
  // verona-garda
  { name: 'Verona', area: 'verona-garda', rovereto: 65, trento: 90 },
  { name: 'Malcesine', area: 'verona-garda', rovereto: 50, trento: 75 },
  { name: 'Bardolino', area: 'verona-garda', rovereto: 65, trento: 95 },
  { name: 'Lazise', area: 'verona-garda', rovereto: 65, trento: 95 },
  { name: 'Garda', area: 'verona-garda', rovereto: 60 },
  { name: 'Peschiera del Garda', area: 'verona-garda', rovereto: 75 },
  { name: 'Torri del Benaco', area: 'verona-garda', rovereto: 60 },
  { name: 'Brenzone sul Garda', aka: ['Brenzone'], area: 'verona-garda', rovereto: 55 },
  { name: 'Castelnuovo del Garda', area: 'verona-garda', rovereto: 70 },
  { name: 'Cavaion Veronese', area: 'verona-garda' },
  { name: 'Costermano sul Garda', aka: ['Costermano'], area: 'verona-garda', rovereto: 60 },
  { name: 'Affi', area: 'verona-garda', rovereto: 55 },
  { name: 'Sona', area: 'verona-garda', rovereto: 70 },
  { name: 'Pastrengo', area: 'verona-garda', rovereto: 65 },
  { name: 'Villafranca di Verona', area: 'verona-garda' },
  { name: 'San Giovanni Lupatoto', area: 'verona-garda' },
  { name: 'Negrar di Valpolicella', area: 'verona-garda' },
  { name: 'San Pietro in Cariano', area: 'verona-garda' },
  { name: "Sant'Ambrogio di Valpolicella", area: 'verona-garda' },
  { name: 'Bussolengo', area: 'verona-garda', rovereto: 65 },
  { name: 'Pescantina', area: 'verona-garda' },
  { name: 'Soave', area: 'verona-garda' },
  { name: 'Legnago', area: 'verona-garda' },
  { name: 'Caprino Veronese', area: 'verona-garda' },
  { name: 'San Zeno di Montagna', area: 'verona-garda', rovereto: 60 },
  { name: 'Ferrara di Monte Baldo', area: 'verona-garda', rovereto: 50 },
  { name: 'Sommacampagna', area: 'verona-garda', rovereto: 70 },
  { name: 'Valeggio sul Mincio', area: 'verona-garda', rovereto: 75 },
  // veneto
  { name: 'Vicenza', area: 'veneto', rovereto: 80, trento: 90 },
  { name: 'Padova', area: 'veneto', rovereto: 100 },
  { name: 'Bassano del Grappa', aka: ['Bassano'], area: 'veneto', rovereto: 85 },
  { name: 'Venezia', area: 'veneto' },
  { name: 'Treviso', area: 'veneto' },
  { name: 'Belluno', area: 'veneto' },
  { name: 'Rovigo', area: 'veneto' },
  { name: 'Schio', area: 'veneto', rovereto: 50, trento: 70 },
  { name: 'Thiene', area: 'veneto', rovereto: 60 },
  { name: 'Marostica', area: 'veneto' },
  { name: 'Asiago', area: 'veneto', rovereto: 75 },
  { name: 'Castelfranco Veneto', area: 'veneto' },
  { name: 'Cassola', area: 'veneto', rovereto: 85 },
  { name: 'Rosà', area: 'veneto', rovereto: 85 },
  { name: 'Valdagno', area: 'veneto', rovereto: 70 },
  { name: 'Noventa Vicentina', area: 'veneto' },
  { name: 'Fontaniva', area: 'veneto' },
  // lombardia
  { name: 'Brescia', area: 'lombardia', rovereto: 95, trento: 120 },
  { name: 'Montichiari', area: 'lombardia', rovereto: 80 },
  { name: 'Mantova', area: 'lombardia', rovereto: 80, trento: 105 },
  { name: 'Milano', area: 'lombardia', rovereto: 150, trento: 170 },
  { name: 'Bergamo', area: 'lombardia', rovereto: 130 },
  { name: 'Cremona', area: 'lombardia' },
  { name: 'Sirmione', area: 'lombardia', rovereto: 65, trento: 90 },
  { name: 'Desenzano del Garda', aka: ['Desenzano'], area: 'lombardia', rovereto: 60, trento: 85 },
  { name: 'Salò', area: 'lombardia', rovereto: 70 },
  { name: 'Limone sul Garda', area: 'lombardia', rovereto: 45, trento: 60 },
  { name: 'Gardone Riviera', aka: ['Gardone'], area: 'lombardia', rovereto: 70 },
  { name: 'Rho', area: 'lombardia' },
  { name: 'Monza', area: 'lombardia' },
  // emilia-romagna
  { name: 'Bologna', area: 'emilia-romagna' },
  { name: 'Modena', area: 'emilia-romagna' },
  { name: 'Parma', area: 'emilia-romagna' },
  { name: 'Reggio Emilia', area: 'emilia-romagna' },
  { name: 'Ferrara', area: 'emilia-romagna' },
  { name: 'Rimini', area: 'emilia-romagna' },
  { name: 'Ravenna', area: 'emilia-romagna' },
  // piemonte
  { name: 'Torino', area: 'piemonte' },
  // toscana
  { name: 'Lucca', area: 'toscana' },
  { name: 'Firenze', area: 'toscana' },
  { name: 'Pisa', area: 'toscana' },
  // abroad
  { name: 'Essen', area: 'abroad' },
  { name: 'Innsbruck', area: 'abroad' },
  { name: 'München', aka: ['Munich'], area: 'abroad' },
  { name: 'Wien', aka: ['Vienna'], area: 'abroad' },
]

/** `name` and every `aka` of a row. */
export function placeNames(p: Place): readonly string[] {
  return p.aka ? [p.name, ...p.aka] : [p.name]
}
