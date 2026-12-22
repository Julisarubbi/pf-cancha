// Lo escribe scripts/importar-transferencias.mjs con las ventas y las compras de MapaFut. No se edita a mano.
// Un club sin escudo de PF va con src null: el pase se ve, pero no se elige hasta que esté su escudo.
export const TRANSFERENCIAS = {
 "celeste-y-blanca": {
  "club": {
   "club": "Racing Club",
   "src": "escudos-pf/Argentina/RACING%20CLUB.webp"
  },
  "ventas": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Fácil",
     "desc": "Los pases que todos recuerdan."
    },
    {
     "id": 2,
     "titulo": "Media-fácil",
     "desc": "Ídolos y ventas grandes de los últimos años."
    },
    {
     "id": 3,
     "titulo": "Media",
     "desc": "Hay que haberlos visto irse."
    },
    {
     "id": 4,
     "titulo": "Media-difícil",
     "desc": "Ventas que pasaron más desapercibidas."
    },
    {
     "id": 5,
     "titulo": "Difícil",
     "desc": "Salieron del club, y pocos se acuerdan a dónde."
    }
   ],
   "pases": [
    {
     "id": "lautaro-martinez-inter",
     "jugador": "Lautaro Martínez",
     "nivel": 1,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€25.000.000",
     "anio": "2018/19"
    },
    {
     "id": "carlos-charly-alcaraz-southampton",
     "jugador": "Carlos «Charly» Alcaraz",
     "nivel": 1,
     "otro": {
      "club": "Southampton",
      "src": "escudos-pf/Inglaterra/SOUTHAMPTON.webp"
     },
     "monto": "€13.650.000",
     "anio": "2022/23"
    },
    {
     "id": "marcos-acuna-sporting-cp",
     "jugador": "Marcos Acuña",
     "nivel": 1,
     "otro": {
      "club": "Sporting CP",
      "src": "escudos-pf/Portugal/SPORTING%20LISBOA.webp"
     },
     "monto": "€9.590.000",
     "anio": "2017/18"
    },
    {
     "id": "rodrigo-de-paul-valencia",
     "jugador": "Rodrigo De Paul",
     "nivel": 1,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€6.550.000",
     "anio": "2014/15"
    },
    {
     "id": "luciano-vietto-villarreal",
     "jugador": "Luciano Vietto",
     "nivel": 1,
     "otro": {
      "club": "Villarreal",
      "src": "escudos-pf/Espa%C3%B1a/VILLAREAL.webp"
     },
     "monto": "€5.500.000",
     "anio": "2014/15"
    },
    {
     "id": "juan-musso-udinese",
     "jugador": "Juan Musso",
     "nivel": 1,
     "otro": {
      "club": "Udinese",
      "src": "escudos-pf/Italia/UDINESE.webp"
     },
     "monto": "€4.000.000",
     "anio": "2018/19"
    },
    {
     "id": "sergio-romero-az-alkmaar",
     "jugador": "Sergio Romero",
     "nivel": 1,
     "otro": {
      "club": "AZ Alkmaar",
      "src": "escudos-pf/Holanda/AZ%20ALKMAAR.webp"
     },
     "monto": "€1.450.000",
     "anio": "2007/08"
    },
    {
     "id": "gustavo-bou-tijuana",
     "jugador": "Gustavo Bou",
     "nivel": 1,
     "otro": {
      "club": "Tijuana",
      "src": "escudos-pf/M%C3%A9xico/TIJUANA.webp"
     },
     "monto": "€8.000.000",
     "anio": "2017/18"
    },
    {
     "id": "maximiliano-salas-river-plate",
     "jugador": "Maximiliano Salas",
     "nivel": 1,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€8.000.000",
     "anio": "2025/26"
    },
    {
     "id": "ricardo-centurion-sao-paulo",
     "jugador": "Ricardo Centurión",
     "nivel": 1,
     "otro": {
      "club": "São Paulo",
      "src": "escudos-pf/Brasil/SAO%20PAULO.webp"
     },
     "monto": "€4.200.000",
     "anio": "2014/15"
    },
    {
     "id": "matias-zaracho-atletico-mineiro",
     "jugador": "Matías Zaracho",
     "nivel": 2,
     "otro": {
      "club": "Atlético Mineiro",
      "src": "escudos-pf/Brasil/Atl%C3%A9tico%20Mineiro.webp"
     },
     "monto": "€5.000.000",
     "anio": "2020/21"
    },
    {
     "id": "juan-fernando-quintero-america-de-cali",
     "jugador": "Juan Fernando Quintero",
     "nivel": 2,
     "otro": {
      "club": "América de Cali",
      "src": "escudos-pf/Colombia/AM%C3%89RICA%20DE%20CALI.webp"
     },
     "monto": "€2.400.000",
     "anio": "2024/25"
    },
    {
     "id": "enzo-copetti-charlotte",
     "jugador": "Enzo Copetti",
     "nivel": 2,
     "otro": {
      "club": "Charlotte",
      "src": "escudos-pf/MLS/CHARLOTTE%20FC.webp"
     },
     "monto": "€6.000.000",
     "anio": "2022/23"
    },
    {
     "id": "maxi-moralez-fc-moscu",
     "jugador": "Maxi Moralez",
     "nivel": 2,
     "otro": {
      "club": "FC Moscú",
      "src": null
     },
     "monto": "€5.000.000",
     "anio": "2007/08"
    },
    {
     "id": "renzo-saravia-porto",
     "jugador": "Renzo Saravia",
     "nivel": 2,
     "otro": {
      "club": "Porto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€5.500.000",
     "anio": "2019/20"
    },
    {
     "id": "oscar-romero-shanghai-shenhua",
     "jugador": "Óscar Romero",
     "nivel": 2,
     "otro": {
      "club": "Shanghái Shenhua",
      "src": null
     },
     "monto": "€8.400.000",
     "anio": "2016/17"
    },
    {
     "id": "roger-martinez-jiangsu-suning",
     "jugador": "Roger Martínez",
     "nivel": 2,
     "otro": {
      "club": "Jiangsu Suning",
      "src": null
     },
     "monto": "€8.900.000",
     "anio": "2016/17"
    },
    {
     "id": "juan-nardoni-gremio",
     "jugador": "Juan Nardoni",
     "nivel": 2,
     "otro": {
      "club": "Grêmio",
      "src": "escudos-pf/Brasil/GREMIO.webp"
     },
     "monto": "€6.750.000",
     "anio": "2025/26"
    },
    {
     "id": "anibal-moreno-palmeiras",
     "jugador": "Aníbal Moreno",
     "nivel": 2,
     "otro": {
      "club": "Palmeiras",
      "src": "escudos-pf/Brasil/PALMEIRAS.webp"
     },
     "monto": "€6.450.000",
     "anio": "2023/24"
    },
    {
     "id": "bruno-zuculini-manchester-city",
     "jugador": "Bruno Zuculini",
     "nivel": 2,
     "otro": {
      "club": "Manchester City",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20CITY.webp"
     },
     "monto": "€2.500.000",
     "anio": "2014/15"
    },
    {
     "id": "tomas-aviles-inter-miami",
     "jugador": "Tomás Avilés",
     "nivel": 3,
     "otro": {
      "club": "Inter Miami",
      "src": "escudos-pf/MLS/INTER%20MIAMI.webp"
     },
     "monto": "€6.300.000",
     "anio": "2023/24"
    },
    {
     "id": "pol-fernandez-cruz-azul",
     "jugador": "Pol Fernández",
     "nivel": 3,
     "otro": {
      "club": "Cruz Azul",
      "src": "escudos-pf/M%C3%A9xico/CRUZ%20AZUL.webp"
     },
     "monto": "€4.430.000",
     "anio": "2019/20"
    },
    {
     "id": "gonzalo-bergessio-benfica",
     "jugador": "Gonzalo Bergessio",
     "nivel": 3,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€2.500.000",
     "anio": "2007/08"
    },
    {
     "id": "leandro-grimi-milan",
     "jugador": "Leandro Grimi",
     "nivel": 3,
     "otro": {
      "club": "Milan",
      "src": "escudos-pf/Italia/MILAN.webp"
     },
     "monto": "€2.500.000",
     "anio": "2006/07"
    },
    {
     "id": "franco-zuculini-hoffenheim",
     "jugador": "Franco Zuculini",
     "nivel": 3,
     "otro": {
      "club": "Hoffenheim",
      "src": "escudos-pf/Alemania/HOFFENHEIM.webp"
     },
     "monto": "€4.600.000",
     "anio": "2009/10"
    },
    {
     "id": "lisandro-lopez-porto",
     "jugador": "Lisandro López",
     "nivel": 3,
     "otro": {
      "club": "Porto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€2.300.000",
     "anio": "2005/06"
    },
    {
     "id": "claudio-piojo-lopez-valencia",
     "jugador": "Claudio «Piojo» López",
     "nivel": 3,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€3.360.000",
     "anio": "1996/97"
    },
    {
     "id": "teofilo-gutierrez-cruz-azul",
     "jugador": "Teófilo Gutiérrez",
     "nivel": 3,
     "otro": {
      "club": "Cruz Azul",
      "src": "escudos-pf/M%C3%A9xico/CRUZ%20AZUL.webp"
     },
     "monto": "€2.280.000",
     "anio": "2012/13"
    },
    {
     "id": "marcelo-delgado-boca-juniors",
     "jugador": "Marcelo Delgado",
     "nivel": 3,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€6.000.000",
     "anio": "1999/00"
    },
    {
     "id": "luciano-lollo-river-plate",
     "jugador": "Luciano Lollo",
     "nivel": 3,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€3.150.000",
     "anio": "2016/17"
    },
    {
     "id": "johan-carbonero-internacional",
     "jugador": "Johan Carbonero",
     "nivel": 4,
     "otro": {
      "club": "Internacional",
      "src": "escudos-pf/Brasil/INTERNACIONAL.webp"
     },
     "monto": "€3.410.000",
     "anio": "2025/26"
    },
    {
     "id": "andres-ibarguen-america",
     "jugador": "Andrés Ibargüen",
     "nivel": 4,
     "otro": {
      "club": "América",
      "src": "escudos-pf/M%C3%A9xico/AM%C3%89RICA.webp"
     },
     "monto": "€3.300.000",
     "anio": "2017/18"
    },
    {
     "id": "valentin-viola-sporting-cp",
     "jugador": "Valentín Viola",
     "nivel": 4,
     "otro": {
      "club": "Sporting CP",
      "src": "escudos-pf/Portugal/SPORTING%20LISBOA.webp"
     },
     "monto": "€4.000.000",
     "anio": "2012/13"
    },
    {
     "id": "giovanni-moreno-shanghai-shenhua",
     "jugador": "Giovanni Moreno",
     "nivel": 4,
     "otro": {
      "club": "Shanghái Shenhua",
      "src": null
     },
     "monto": "€4.500.000",
     "anio": "2012/13"
    },
    {
     "id": "gonzalo-piovi-cruz-azul",
     "jugador": "Gonzalo Piovi",
     "nivel": 4,
     "otro": {
      "club": "Cruz Azul",
      "src": "escudos-pf/M%C3%A9xico/CRUZ%20AZUL.webp"
     },
     "monto": "€2.220.000",
     "anio": "2023/24"
    },
    {
     "id": "jose-luis-gomez-lanus",
     "jugador": "José Luis Gómez",
     "nivel": 4,
     "otro": {
      "club": "Lanús",
      "src": "escudos-pf/Argentina/LAN%C3%9AS.webp"
     },
     "monto": "€2.200.000",
     "anio": "2017/18"
    },
    {
     "id": "agustin-almendra-necaxa",
     "jugador": "Agustín Almendra",
     "nivel": 4,
     "otro": {
      "club": "Necaxa",
      "src": "escudos-pf/M%C3%A9xico/NECAXA.webp"
     },
     "monto": "€2.150.000",
     "anio": "2025/26"
    },
    {
     "id": "gabriel-hauche-tijuana",
     "jugador": "Gabriel Hauche",
     "nivel": 4,
     "otro": {
      "club": "Tijuana",
      "src": "escudos-pf/M%C3%A9xico/TIJUANA.webp"
     },
     "monto": "€1.650.000",
     "anio": "2014/15"
    },
    {
     "id": "gabriel-mercado-estudiantes-lp",
     "jugador": "Gabriel Mercado",
     "nivel": 4,
     "otro": {
      "club": "Estudiantes LP",
      "src": "escudos-pf/Argentina/ESTUDIANTES%20(LP).webp"
     },
     "monto": "€640.000",
     "anio": "2010/11"
    },
    {
     "id": "mariano-gonzalez-palermo",
     "jugador": "Mariano González",
     "nivel": 4,
     "otro": {
      "club": "Palermo",
      "src": "escudos-pf/Italia/PALERMO.webp"
     },
     "monto": "€3.500.000",
     "anio": "2004/05"
    },
    {
     "id": "sixto-peralta-inter",
     "jugador": "Sixto Peralta",
     "nivel": 5,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€4.500.000",
     "anio": "2000/01"
    },
    {
     "id": "angel-morales-cruz-azul",
     "jugador": "Ángel Morales",
     "nivel": 5,
     "otro": {
      "club": "Cruz Azul",
      "src": "escudos-pf/M%C3%A9xico/CRUZ%20AZUL.webp"
     },
     "monto": "€3.500.000",
     "anio": "1999/00"
    },
    {
     "id": "esteban-fuertes-colon",
     "jugador": "Esteban Fuertes",
     "nivel": 5,
     "otro": {
      "club": "Colón",
      "src": "escudos-pf/Argentina/Col%C3%B3n.webp"
     },
     "monto": "€3.000.000",
     "anio": "1997/98"
    },
    {
     "id": "gabriel-loeschbor-rennes",
     "jugador": "Gabriel Loeschbor",
     "nivel": 5,
     "otro": {
      "club": "Rennes",
      "src": "escudos-pf/Francia/RENNES.webp"
     },
     "monto": "€2.610.000",
     "anio": "2002/03"
    },
    {
     "id": "gaston-cordoba-sampdoria",
     "jugador": "Gastón Córdoba",
     "nivel": 5,
     "otro": {
      "club": "Sampdoria",
      "src": "escudos-pf/Italia/SAMPDORIA.webp"
     },
     "monto": "€2.500.000",
     "anio": "1998/99"
    },
    {
     "id": "lucas-castro-catania",
     "jugador": "Lucas Castro",
     "nivel": 5,
     "otro": {
      "club": "Catania",
      "src": "escudos-pf/Italia/CATANIA.webp"
     },
     "monto": "€2.000.000",
     "anio": "2012/13"
    },
    {
     "id": "ruben-paz-genoa",
     "jugador": "Rubén Paz",
     "nivel": 5,
     "otro": {
      "club": "Genoa",
      "src": "escudos-pf/Italia/GENOA.webp"
     },
     "monto": "€600.000",
     "anio": "1989/90"
    },
    {
     "id": "pedro-waldemar-manfredini-roma",
     "jugador": "Pedro Waldemar Manfredini",
     "nivel": 5,
     "otro": {
      "club": "Roma",
      "src": "escudos-pf/Italia/ROMA.webp"
     },
     "monto": "78 MILLONES DE LIRAS",
     "anio": "1959"
    },
    {
     "id": "omar-corbatta-boca-juniors",
     "jugador": "Omar Corbatta",
     "nivel": 5,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "12 MILLONES DE PESOS M/N",
     "anio": "1963"
    },
    {
     "id": "ubaldo-fillol-river-plate",
     "jugador": "Ubaldo Fillol",
     "nivel": 5,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "60 MILLONES DE PESOS",
     "anio": "1973"
    }
   ]
  },
  "compras": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Fácil",
     "desc": "Las llegadas que todos recuerdan."
    },
    {
     "id": 2,
     "titulo": "Media-fácil",
     "desc": "Refuerzos grandes de los últimos años."
    },
    {
     "id": 3,
     "titulo": "Media",
     "desc": "Hay que acordarse de dónde vinieron."
    },
    {
     "id": 4,
     "titulo": "Media-difícil",
     "desc": "Llegadas que pasaron más desapercibidas, y algunas de otra época."
    },
    {
     "id": 5,
     "titulo": "Difícil",
     "desc": "Compras que casi nadie tiene presentes, con montos de su época."
    }
   ],
   "pases": [
    {
     "id": "ricardo-centurion-de-genoa",
     "jugador": "Ricardo Centurión",
     "nivel": 1,
     "otro": {
      "club": "Genoa",
      "src": "escudos-pf/Italia/GENOA.webp"
     },
     "monto": "€3.500.000",
     "anio": "2017/18"
    },
    {
     "id": "gustavo-bou-de-tijuana",
     "jugador": "Gustavo Bou",
     "nivel": 1,
     "otro": {
      "club": "Tijuana",
      "src": "escudos-pf/M%C3%A9xico/TIJUANA.webp"
     },
     "monto": "2 M € (PRÉSTAMO)",
     "anio": "2015/16"
    },
    {
     "id": "matias-zaracho-de-atletico-mineiro",
     "jugador": "Matías Zaracho",
     "nivel": 1,
     "otro": {
      "club": "Atlético Mineiro",
      "src": "escudos-pf/Brasil/Atl%C3%A9tico%20Mineiro.webp"
     },
     "monto": "€1.650.000",
     "anio": "2024/25"
    },
    {
     "id": "marcelo-diaz-de-pumas",
     "jugador": "Marcelo Díaz",
     "nivel": 1,
     "otro": {
      "club": "Pumas",
      "src": "escudos-pf/M%C3%A9xico/PUMAS.webp"
     },
     "monto": "€2.200.000",
     "anio": "2018/19"
    },
    {
     "id": "leonardo-sigali-de-dinamo-zagreb",
     "jugador": "Leonardo Sigali",
     "nivel": 1,
     "otro": {
      "club": "Dinamo Zagreb",
      "src": null
     },
     "monto": "€1.680.000",
     "anio": "2017/18"
    },
    {
     "id": "teofilo-gutierrez-de-trabzonspor",
     "jugador": "Teófilo Gutiérrez",
     "nivel": 1,
     "otro": {
      "club": "Trabzonspor",
      "src": "escudos-pf/Resto%20del%20mundo/TRABZONSPOR.webp"
     },
     "monto": "€1.300.000",
     "anio": "2010/11"
    },
    {
     "id": "gabriel-arias-de-defensa-y-justicia",
     "jugador": "Gabriel Arias",
     "nivel": 1,
     "otro": {
      "club": "Defensa y Justicia",
      "src": "escudos-pf/Argentina/DEFENSA%20Y%20JUSTICIA.webp"
     },
     "monto": "€1.050.000",
     "anio": "2018/19"
    },
    {
     "id": "juan-nardoni-de-union",
     "jugador": "Juan Nardoni",
     "nivel": 1,
     "otro": {
      "club": "Unión",
      "src": "escudos-pf/Argentina/UNI%C3%93N.webp"
     },
     "monto": "€5.700.000",
     "anio": "2022/23"
    },
    {
     "id": "giovanni-moreno-de-atletico-nacional",
     "jugador": "Giovanni Moreno",
     "nivel": 1,
     "otro": {
      "club": "Atlético Nacional",
      "src": "escudos-pf/Colombia/Atl%C3%A9tico%20Nacional.webp"
     },
     "monto": "€3.200.000",
     "anio": "2010/11"
    },
    {
     "id": "edwin-cardona-de-tijuana",
     "jugador": "Edwin Cardona",
     "nivel": 2,
     "otro": {
      "club": "Tijuana",
      "src": "escudos-pf/M%C3%A9xico/TIJUANA.webp"
     },
     "monto": "€2.900.000",
     "anio": "2021/22"
    },
    {
     "id": "andres-ibarguen-de-atletico-nacional",
     "jugador": "Andrés Ibargüen",
     "nivel": 2,
     "otro": {
      "club": "Atlético Nacional",
      "src": "escudos-pf/Colombia/Atl%C3%A9tico%20Nacional.webp"
     },
     "monto": "€3.500.000",
     "anio": "2017/18"
    },
    {
     "id": "oscar-romero-de-cerro-porteno",
     "jugador": "Óscar Romero",
     "nivel": 2,
     "otro": {
      "club": "Cerro Porteño",
      "src": "escudos-pf/Paraguay/CERRO%20PORTE%C3%91O.webp"
     },
     "monto": "€2.400.000",
     "anio": "2014/15"
    },
    {
     "id": "pol-fernandez-de-godoy-cruz",
     "jugador": "Pol Fernández",
     "nivel": 2,
     "otro": {
      "club": "Godoy Cruz",
      "src": "escudos-pf/Argentina/GODOY%20CRUZ.webp"
     },
     "monto": "€1.300.000",
     "anio": "2018/19"
    },
    {
     "id": "renzo-saravia-de-belgrano",
     "jugador": "Renzo Saravia",
     "nivel": 2,
     "otro": {
      "club": "Belgrano",
      "src": "escudos-pf/Argentina/BELGRANO%20(C).webp"
     },
     "monto": "€1.150.000",
     "anio": "2018/19"
    },
    {
     "id": "eugenio-mena-de-bahia",
     "jugador": "Eugenio Mena",
     "nivel": 2,
     "otro": {
      "club": "Bahia",
      "src": "escudos-pf/Brasil/BAH%C3%8DA.webp"
     },
     "monto": "€855.000",
     "anio": "2018/19"
    },
    {
     "id": "nery-dominguez-de-queretaro",
     "jugador": "Nery Domínguez",
     "nivel": 2,
     "otro": {
      "club": "Querétaro",
      "src": "escudos-pf/M%C3%A9xico/QUER%C3%89TARO.webp"
     },
     "monto": "€880.000",
     "anio": "2018/19"
    },
    {
     "id": "enzo-copetti-de-atletico-de-rafaela",
     "jugador": "Enzo Copetti",
     "nivel": 2,
     "otro": {
      "club": "Atlético de Rafaela",
      "src": "escudos-pf/Argentina/ATL%C3%89TICO%20RAFAELA.webp"
     },
     "monto": "€620.000",
     "anio": "2021/22"
    },
    {
     "id": "alejandro-donatti-de-tijuana",
     "jugador": "Alejandro Donatti",
     "nivel": 2,
     "otro": {
      "club": "Tijuana",
      "src": "escudos-pf/M%C3%A9xico/TIJUANA.webp"
     },
     "monto": "€1.600.000",
     "anio": "2017/18"
    },
    {
     "id": "maximiliano-salas-de-palestino",
     "jugador": "Maximiliano Salas",
     "nivel": 2,
     "otro": {
      "club": "Palestino",
      "src": "escudos-pf/Chile/PALESTINO.webp"
     },
     "monto": "€1.440.000",
     "anio": "2024/25"
    },
    {
     "id": "matias-rojas-de-cerro-porteno",
     "jugador": "Matías Rojas",
     "nivel": 3,
     "otro": {
      "club": "Cerro Porteño",
      "src": "escudos-pf/Paraguay/CERRO%20PORTE%C3%91O.webp"
     },
     "monto": "€2.200.000",
     "anio": "2019/20"
    },
    {
     "id": "johan-carbonero-de-gimnasia",
     "jugador": "Johan Carbonero",
     "nivel": 3,
     "otro": {
      "club": "Gimnasia",
      "src": "escudos-pf/Argentina/GIMNASIA%20(LP).webp"
     },
     "monto": "€3.590.000",
     "anio": "2022/23"
    },
    {
     "id": "santiago-sosa-de-atlanta-united",
     "jugador": "Santiago Sosa",
     "nivel": 3,
     "otro": {
      "club": "Atlanta United",
      "src": "escudos-pf/MLS/ATLANTA%20UNITED.webp"
     },
     "monto": "€3.800.000",
     "anio": "2024/25"
    },
    {
     "id": "maximiliano-romero-de-psv",
     "jugador": "Maximiliano Romero",
     "nivel": 3,
     "otro": {
      "club": "PSV",
      "src": "escudos-pf/Holanda/PSV.webp"
     },
     "monto": "€2.470.000",
     "anio": "2023/24"
    },
    {
     "id": "gabriel-rojas-de-queretaro",
     "jugador": "Gabriel Rojas",
     "nivel": 3,
     "otro": {
      "club": "Querétaro",
      "src": "escudos-pf/M%C3%A9xico/QUER%C3%89TARO.webp"
     },
     "monto": "€2.300.000",
     "anio": "2022/23"
    },
    {
     "id": "tomas-chancalay-de-colon",
     "jugador": "Tomás Chancalay",
     "nivel": 3,
     "otro": {
      "club": "Colón",
      "src": "escudos-pf/Argentina/Col%C3%B3n.webp"
     },
     "monto": "€1.100.000",
     "anio": "2021/22"
    },
    {
     "id": "augusto-solari-de-river-plate",
     "jugador": "Augusto Solari",
     "nivel": 3,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€2.000.000",
     "anio": "2017/18"
    },
    {
     "id": "tomas-conechny-de-alaves",
     "jugador": "Tomás Conechny",
     "nivel": 3,
     "otro": {
      "club": "Alavés",
      "src": "escudos-pf/Espa%C3%B1a/ALAV%C3%89S.webp"
     },
     "monto": "€3.000.000",
     "anio": "2025/26"
    },
    {
     "id": "matko-miljevic-de-huracan",
     "jugador": "Matko Miljevic",
     "nivel": 3,
     "otro": {
      "club": "Huracán",
      "src": "escudos-pf/Argentina/HURAC%C3%81N.webp"
     },
     "monto": "€2.600.000",
     "anio": "2025/26"
    },
    {
     "id": "gaston-martirena-de-liverpool-uruguay",
     "jugador": "Gastón Martirena",
     "nivel": 4,
     "otro": {
      "club": "Liverpool (Uruguay)",
      "src": "escudos-pf/Uruguay/LIVERPOOL.webp"
     },
     "monto": "€2.350.000",
     "anio": "2023/24"
    },
    {
     "id": "leonel-miranda-de-defensa-y-justicia",
     "jugador": "Leonel Miranda",
     "nivel": 4,
     "otro": {
      "club": "Defensa y Justicia",
      "src": "escudos-pf/Argentina/DEFENSA%20Y%20JUSTICIA.webp"
     },
     "monto": "€2.700.000",
     "anio": "2020/21"
    },
    {
     "id": "santiago-solari-de-defensa-y-justicia",
     "jugador": "Santiago Solari",
     "nivel": 4,
     "otro": {
      "club": "Defensa y Justicia",
      "src": "escudos-pf/Argentina/DEFENSA%20Y%20JUSTICIA.webp"
     },
     "monto": "€2.740.000",
     "anio": "2023/24"
    },
    {
     "id": "nazareno-colombo-de-defensa-y-justicia",
     "jugador": "Nazareno Colombo",
     "nivel": 4,
     "otro": {
      "club": "Defensa y Justicia",
      "src": "escudos-pf/Argentina/DEFENSA%20Y%20JUSTICIA.webp"
     },
     "monto": "€2.800.000",
     "anio": "2023/24"
    },
    {
     "id": "richard-sanchez-de-america",
     "jugador": "Richard Sánchez",
     "nivel": 4,
     "otro": {
      "club": "América",
      "src": "escudos-pf/M%C3%A9xico/AM%C3%89RICA.webp"
     },
     "monto": "€2.750.000",
     "anio": "2024/25"
    },
    {
     "id": "benjamin-garre-de-manchester-city-sub-23",
     "jugador": "Benjamín Garré",
     "nivel": 4,
     "otro": {
      "club": "Manchester City sub-23",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20CITY.webp"
     },
     "monto": "€2.250.000",
     "anio": "2019/20"
    },
    {
     "id": "anibal-moreno-de-newells",
     "jugador": "Aníbal Moreno",
     "nivel": 4,
     "otro": {
      "club": "Newell's",
      "src": "escudos-pf/Argentina/NEWELL%C2%B4S.webp"
     },
     "monto": "€1.170.000",
     "anio": "2021/22"
    },
    {
     "id": "gonzalo-piovi-de-argentinos-juniors",
     "jugador": "Gonzalo Piovi",
     "nivel": 4,
     "otro": {
      "club": "Argentinos Juniors",
      "src": "escudos-pf/Argentina/Argentinos%20Jrs.webp"
     },
     "monto": "€800.000",
     "anio": "2017/18"
    },
    {
     "id": "facundo-cambeses-de-banfield",
     "jugador": "Facundo Cambeses",
     "nivel": 4,
     "otro": {
      "club": "Banfield",
      "src": "escudos-pf/Argentina/BANFIELD.webp"
     },
     "monto": "€1.830.000",
     "anio": "2023/24"
    },
    {
     "id": "marcelo-meli-de-boca-juniors",
     "jugador": "Marcelo Meli",
     "nivel": 5,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€1.500.000",
     "anio": "2016/17"
    },
    {
     "id": "angel-morales-de-sampdoria",
     "jugador": "Ángel Morales",
     "nivel": 5,
     "otro": {
      "club": "Sampdoria",
      "src": "escudos-pf/Italia/SAMPDORIA.webp"
     },
     "monto": "€3.000.000",
     "anio": "1998/99"
    },
    {
     "id": "sixto-peralta-de-inter",
     "jugador": "Sixto Peralta",
     "nivel": 5,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€2.000.000",
     "anio": "2002/03"
    },
    {
     "id": "pablo-luguercio-de-estudiantes-lp",
     "jugador": "Pablo Lugüercio",
     "nivel": 5,
     "otro": {
      "club": "Estudiantes LP",
      "src": "escudos-pf/Argentina/ESTUDIANTES%20(LP).webp"
     },
     "monto": "€965.000",
     "anio": "2008/09"
    },
    {
     "id": "patricio-toranzo-de-huracan",
     "jugador": "Patricio Toranzo",
     "nivel": 5,
     "otro": {
      "club": "Huracán",
      "src": "escudos-pf/Argentina/HURAC%C3%81N.webp"
     },
     "monto": "€983.000",
     "anio": "2010/11"
    },
    {
     "id": "maxi-moralez-de-fc-moscu",
     "jugador": "Maxi Moralez",
     "nivel": 5,
     "otro": {
      "club": "FC Moscú",
      "src": null
     },
     "monto": "€900.000",
     "anio": "2007/08"
    },
    {
     "id": "gabriel-hauche-de-argentinos-juniors",
     "jugador": "Gabriel Hauche",
     "nivel": 5,
     "otro": {
      "club": "Argentinos Juniors",
      "src": "escudos-pf/Argentina/Argentinos%20Jrs.webp"
     },
     "monto": "€2.100.000",
     "anio": "2009/10"
    },
    {
     "id": "claudio-bieler-de-ldu-quito",
     "jugador": "Claudio Bieler",
     "nivel": 5,
     "otro": {
      "club": "LDU Quito",
      "src": "escudos-pf/Ecuador/LIGA%20DE%20QUITO.webp"
     },
     "monto": "€1.400.000",
     "anio": "2009/10"
    },
    {
     "id": "lucas-orban-de-genoa",
     "jugador": "Lucas Orbán",
     "nivel": 5,
     "otro": {
      "club": "Genoa",
      "src": "escudos-pf/Italia/GENOA.webp"
     },
     "monto": "€2.500.000",
     "anio": "2017/18"
    },
    {
     "id": "ubaldo-fillol-de-quilmes",
     "jugador": "Ubaldo Fillol",
     "nivel": 5,
     "otro": {
      "club": "Quilmes",
      "src": "escudos-pf/Argentina/QUILMES.webp"
     },
     "monto": "15 MILLONES DE PESOS",
     "anio": "1972"
    }
   ]
  }
 },
 "azul-y-oro": {
  "club": {
   "club": "Boca Juniors",
   "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
  },
  "ventas": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Fácil",
     "desc": "Los pases que todos recuerdan."
    },
    {
     "id": 2,
     "titulo": "Media-fácil",
     "desc": "Ídolos y ventas grandes de los últimos años."
    },
    {
     "id": 3,
     "titulo": "Media",
     "desc": "Hay que haberlos visto irse."
    },
    {
     "id": 4,
     "titulo": "Media-difícil",
     "desc": "Ventas que pasaron más desapercibidas."
    },
    {
     "id": 5,
     "titulo": "Difícil",
     "desc": "Salieron del club, y pocos se acuerdan a dónde."
    }
   ],
   "pases": [
    {
     "id": "rodrigo-bentancur-juventus",
     "jugador": "Rodrigo Bentancur",
     "nivel": 1,
     "otro": {
      "club": "Juventus",
      "src": "escudos-pf/Italia/JUVENTUS.webp"
     },
     "monto": "€23.500.000",
     "anio": "2017/18"
    },
    {
     "id": "walter-samuel-roma",
     "jugador": "Walter Samuel",
     "nivel": 1,
     "otro": {
      "club": "Roma",
      "src": "escudos-pf/Italia/ROMA.webp"
     },
     "monto": "€20.800.000",
     "anio": "2000/01"
    },
    {
     "id": "fernando-gago-real-madrid",
     "jugador": "Fernando Gago",
     "nivel": 1,
     "otro": {
      "club": "Real Madrid",
      "src": "escudos-pf/Espa%C3%B1a/REAL%20MADRID.webp"
     },
     "monto": "€20.500.000",
     "anio": "2006/07"
    },
    {
     "id": "ever-banega-valencia",
     "jugador": "Éver Banega",
     "nivel": 1,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€18.000.000",
     "anio": "2007/08"
    },
    {
     "id": "carlos-tevez-corinthians",
     "jugador": "Carlos Tevez",
     "nivel": 1,
     "otro": {
      "club": "Corinthians",
      "src": "escudos-pf/Brasil/CORINTHIANS.webp"
     },
     "monto": "€15.000.000",
     "anio": "2004/05"
    },
    {
     "id": "juan-roman-riquelme-barcelona",
     "jugador": "Juan Román Riquelme",
     "nivel": 1,
     "otro": {
      "club": "Barcelona",
      "src": "escudos-pf/Espa%C3%B1a/BARCELONA.webp"
     },
     "monto": "€11.000.000",
     "anio": "2002/03"
    },
    {
     "id": "martin-palermo-villarreal",
     "jugador": "Martín Palermo",
     "nivel": 1,
     "otro": {
      "club": "Villarreal",
      "src": "escudos-pf/Espa%C3%B1a/VILLAREAL.webp"
     },
     "monto": "€7.600.000",
     "anio": "2000/01"
    },
    {
     "id": "leandro-paredes-roma",
     "jugador": "Leandro Paredes",
     "nivel": 1,
     "otro": {
      "club": "Roma",
      "src": "escudos-pf/Italia/ROMA.webp"
     },
     "monto": "€6.000.000",
     "anio": "2015/16"
    },
    {
     "id": "juan-sebastian-veron-sampdoria",
     "jugador": "Juan Sebastián Verón",
     "nivel": 1,
     "otro": {
      "club": "Sampdoria",
      "src": "escudos-pf/Italia/SAMPDORIA.webp"
     },
     "monto": "€5.700.000",
     "anio": "1996/97"
    },
    {
     "id": "cristian-medina-estudiantes-lp",
     "jugador": "Cristian Medina",
     "nivel": 1,
     "otro": {
      "club": "Estudiantes (LP)",
      "src": "escudos-pf/Argentina/ESTUDIANTES%20(LP).webp"
     },
     "monto": "€14.600.000",
     "anio": "2024/25"
    },
    {
     "id": "equi-fernandez-al-qadsiah",
     "jugador": "Equi Fernández",
     "nivel": 2,
     "otro": {
      "club": "Al-Qadsiah",
      "src": null
     },
     "monto": "€18.700.000",
     "anio": "2024/25"
    },
    {
     "id": "nahitan-nandez-cagliari",
     "jugador": "Nahitan Nández",
     "nivel": 2,
     "otro": {
      "club": "Cagliari",
      "src": "escudos-pf/Italia/CAGLIARI.webp"
     },
     "monto": "€16.200.000",
     "anio": "2019/20"
    },
    {
     "id": "wilmar-barrios-zenit",
     "jugador": "Wilmar Barrios",
     "nivel": 2,
     "otro": {
      "club": "Zenit",
      "src": "escudos-pf/Resto%20del%20mundo/ZENIT.webp"
     },
     "monto": "€15.000.000",
     "anio": "2018/19"
    },
    {
     "id": "dario-benedetto-marsella",
     "jugador": "Darío Benedetto",
     "nivel": 2,
     "otro": {
      "club": "Marsella",
      "src": "escudos-pf/Francia/OLYMPIQUE%20MARSELLA.webp"
     },
     "monto": "€14.000.000",
     "anio": "2019/20"
    },
    {
     "id": "alan-varela-porto",
     "jugador": "Alan Varela",
     "nivel": 2,
     "otro": {
      "club": "Porto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€8.000.000",
     "anio": "2023/24"
    },
    {
     "id": "rodrigo-palacio-genoa",
     "jugador": "Rodrigo Palacio",
     "nivel": 2,
     "otro": {
      "club": "Genoa",
      "src": "escudos-pf/Italia/GENOA.webp"
     },
     "monto": "€4.900.000",
     "anio": "2009/10"
    },
    {
     "id": "gabriel-batistuta-fiorentina",
     "jugador": "Gabriel Batistuta",
     "nivel": 2,
     "otro": {
      "club": "Fiorentina",
      "src": "escudos-pf/Italia/FIORENTINA.webp"
     },
     "monto": "€2.500.000",
     "anio": "1991/92"
    },
    {
     "id": "aaron-anselmino-chelsea",
     "jugador": "Aarón Anselmino",
     "nivel": 2,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€16.500.000",
     "anio": "2024/25"
    },
    {
     "id": "leonardo-balerdi-borussia-dortmund",
     "jugador": "Leonardo Balerdi",
     "nivel": 2,
     "otro": {
      "club": "Borussia Dortmund",
      "src": "escudos-pf/Alemania/BORUSSIA%20DORTMUND.webp"
     },
     "monto": "€15.500.000",
     "anio": "2018/19"
    },
    {
     "id": "valentin-barco-brighton",
     "jugador": "Valentín Barco",
     "nivel": 2,
     "otro": {
      "club": "Brighton",
      "src": "escudos-pf/Inglaterra/BRIGHTON%20ALBION.webp"
     },
     "monto": "€9.150.000",
     "anio": "2023/24"
    },
    {
     "id": "lisandro-magallan-ajax",
     "jugador": "Lisandro Magallán",
     "nivel": 3,
     "otro": {
      "club": "Ajax",
      "src": "escudos-pf/Holanda/AJAX.webp"
     },
     "monto": "€9.000.000",
     "anio": "2018/19"
    },
    {
     "id": "mateo-retegui-tigre",
     "jugador": "Mateo Retegui",
     "nivel": 3,
     "otro": {
      "club": "Tigre",
      "src": "escudos-pf/Argentina/TIGRE.webp"
     },
     "monto": "€8.430.000",
     "anio": "2023/24"
    },
    {
     "id": "nicolas-lodeiro-seattle-sounders",
     "jugador": "Nicolás Lodeiro",
     "nivel": 3,
     "otro": {
      "club": "Seattle Sounders",
      "src": "escudos-pf/MLS/SEATTLE%20SOUNDERS.webp"
     },
     "monto": "€5.450.000",
     "anio": "2016/17"
    },
    {
     "id": "esteban-andrada-monterrey",
     "jugador": "Esteban Andrada",
     "nivel": 3,
     "otro": {
      "club": "Monterrey",
      "src": "escudos-pf/M%C3%A9xico/MONTERREY.webp"
     },
     "monto": "€5.000.000",
     "anio": "2021/22"
    },
    {
     "id": "nicolas-burdisso-inter",
     "jugador": "Nicolás Burdisso",
     "nivel": 3,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€3.500.000",
     "anio": "2004/05"
    },
    {
     "id": "jorge-bermudez-olympiacos",
     "jugador": "Jorge Bermúdez",
     "nivel": 3,
     "otro": {
      "club": "Olympiacos",
      "src": "escudos-pf/Resto%20del%20mundo/OLYMPIACOS.webp"
     },
     "monto": "€3.500.000",
     "anio": "2001/02"
    },
    {
     "id": "sebastian-battaglia-villarreal",
     "jugador": "Sebastián Battaglia",
     "nivel": 3,
     "otro": {
      "club": "Villarreal",
      "src": "escudos-pf/Espa%C3%B1a/VILLAREAL.webp"
     },
     "monto": "€2.800.000",
     "anio": "2003/04"
    },
    {
     "id": "nicolas-gaitan-benfica",
     "jugador": "Nicolás Gaitán",
     "nivel": 3,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€8.400.000",
     "anio": "2010/11"
    },
    {
     "id": "exequiel-zeballos-monza",
     "jugador": "Exequiel Zeballos",
     "nivel": 3,
     "otro": {
      "club": "Monza",
      "src": "escudos-pf/Italia/MONZA.webp"
     },
     "monto": "€4.650.000",
     "anio": "2026/27"
    },
    {
     "id": "luca-langoni-new-england-revolution",
     "jugador": "Luca Langoni",
     "nivel": 4,
     "otro": {
      "club": "New England Revolution",
      "src": "escudos-pf/MLS/NEW%20ENGLAND%20REVOLUTION.webp"
     },
     "monto": "€6.200.000",
     "anio": "2024/25"
    },
    {
     "id": "kevin-zenon-atlas",
     "jugador": "Kevin Zenón",
     "nivel": 4,
     "otro": {
      "club": "Atlas",
      "src": "escudos-pf/M%C3%A9xico/ATLAS.webp"
     },
     "monto": "€5.150.000",
     "anio": "2026/27"
    },
    {
     "id": "nicolas-capaldo-red-bull-salzburgo",
     "jugador": "Nicolás Capaldo",
     "nivel": 4,
     "otro": {
      "club": "Red Bull Salzburgo",
      "src": "escudos-pf/Resto%20del%20mundo/RB%20SALZBURG.webp"
     },
     "monto": "€4.500.000",
     "anio": "2021/22"
    },
    {
     "id": "ivan-marcone-elche",
     "jugador": "Iván Marcone",
     "nivel": 4,
     "otro": {
      "club": "Elche",
      "src": "escudos-pf/Espa%C3%B1a/ELCHE.webp"
     },
     "monto": "€4.000.000",
     "anio": "2021/22"
    },
    {
     "id": "luis-vazquez-anderlecht",
     "jugador": "Luis Vázquez",
     "nivel": 4,
     "otro": {
      "club": "Anderlecht",
      "src": "escudos-pf/Resto%20del%20mundo/ANDERLECHT.webp"
     },
     "monto": "€4.500.000",
     "anio": "2023/24"
    },
    {
     "id": "clemente-rodriguez-spartak-moscu",
     "jugador": "Clemente Rodríguez",
     "nivel": 4,
     "otro": {
      "club": "Spartak Moscú",
      "src": null
     },
     "monto": "€4.000.000",
     "anio": "2004/05"
    },
    {
     "id": "marcelo-delgado-cruz-azul",
     "jugador": "Marcelo Delgado",
     "nivel": 4,
     "otro": {
      "club": "Cruz Azul",
      "src": "escudos-pf/M%C3%A9xico/CRUZ%20AZUL.webp"
     },
     "monto": "€2.450.000",
     "anio": "2003/04"
    },
    {
     "id": "kily-gonzalez-real-zaragoza",
     "jugador": "Kily González",
     "nivel": 4,
     "otro": {
      "club": "Real Zaragoza",
      "src": "escudos-pf/Espa%C3%B1a/Zaragoza.webp"
     },
     "monto": "€2.400.000",
     "anio": "1996/97"
    },
    {
     "id": "mauro-boselli-estudiantes-lp",
     "jugador": "Mauro Boselli",
     "nivel": 4,
     "otro": {
      "club": "Estudiantes (LP)",
      "src": "escudos-pf/Argentina/ESTUDIANTES%20(LP).webp"
     },
     "monto": "€5.300.000",
     "anio": "2008/09"
    },
    {
     "id": "anibal-matellan-schalke-04",
     "jugador": "Aníbal Matellán",
     "nivel": 5,
     "otro": {
      "club": "Schalke 04",
      "src": "escudos-pf/Alemania/SCHALKE%2004.webp"
     },
     "monto": "€4.800.000",
     "anio": "2001/02"
    },
    {
     "id": "gaston-avila-royal-antwerp",
     "jugador": "Gastón Ávila",
     "nivel": 5,
     "otro": {
      "club": "Royal Antwerp",
      "src": "escudos-pf/Resto%20del%20mundo/ROYAL%20AMBERES.webp"
     },
     "monto": "€4.400.000",
     "anio": "2022/23"
    },
    {
     "id": "vicente-taborda-panathinaikos",
     "jugador": "Vicente Taborda",
     "nivel": 5,
     "otro": {
      "club": "Panathinaikos",
      "src": "escudos-pf/Resto%20del%20mundo/PANATHINAIKOS.webp"
     },
     "monto": "€4.300.000",
     "anio": "2025/26"
    },
    {
     "id": "nicolas-bertolo-banfield",
     "jugador": "Nicolás Bertolo",
     "nivel": 5,
     "otro": {
      "club": "Banfield",
      "src": "escudos-pf/Argentina/BANFIELD.webp"
     },
     "monto": "€2.320.000",
     "anio": "2008/09"
    },
    {
     "id": "cata-diaz-getafe",
     "jugador": "Cata Díaz",
     "nivel": 5,
     "otro": {
      "club": "Getafe",
      "src": "escudos-pf/Espa%C3%B1a/GETAFE.webp"
     },
     "monto": "€4.000.000",
     "anio": "2007/08"
    },
    {
     "id": "diego-latorre-fiorentina",
     "jugador": "Diego Latorre",
     "nivel": 5,
     "otro": {
      "club": "Fiorentina",
      "src": "escudos-pf/Italia/FIORENTINA.webp"
     },
     "monto": "€1.800.000",
     "anio": "1992/93"
    },
    {
     "id": "emanuel-reynoso-minnesota-united",
     "jugador": "Emanuel Reynoso",
     "nivel": 5,
     "otro": {
      "club": "Minnesota United",
      "src": "escudos-pf/MLS/MINNESOTA%20UNITED.webp"
     },
     "monto": "€4.270.000",
     "anio": "2020/21"
    },
    {
     "id": "rodolfo-arruabarrena-villarreal",
     "jugador": "Rodolfo Arruabarrena",
     "nivel": 5,
     "otro": {
      "club": "Villarreal",
      "src": "escudos-pf/Espa%C3%B1a/VILLAREAL.webp"
     },
     "monto": "€4.200.000",
     "anio": "2000/01"
    },
    {
     "id": "hugo-ibarra-porto",
     "jugador": "Hugo Ibarra",
     "nivel": 5,
     "otro": {
      "club": "Porto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€8.850.000",
     "anio": "2001/02"
    }
   ]
  },
  "compras": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Fácil",
     "desc": "Las llegadas que todos recuerdan."
    },
    {
     "id": 2,
     "titulo": "Media-fácil",
     "desc": "Refuerzos grandes de los últimos años."
    },
    {
     "id": 3,
     "titulo": "Media",
     "desc": "Hay que acordarse de dónde vinieron."
    },
    {
     "id": 4,
     "titulo": "Media-difícil",
     "desc": "Llegadas que pasaron más desapercibidas, y algunas de otra época."
    },
    {
     "id": 5,
     "titulo": "Difícil",
     "desc": "Compras que casi nadie tiene presentes, con montos de su época."
    }
   ],
   "pases": [
    {
     "id": "juan-roman-riquelme-de-villarreal",
     "jugador": "Juan Román Riquelme",
     "nivel": 1,
     "otro": {
      "club": "Villarreal",
      "src": "escudos-pf/Espa%C3%B1a/VILLAREAL.webp"
     },
     "monto": "€12.000.000",
     "anio": "2007/08"
    },
    {
     "id": "carlos-tevez-de-juventus",
     "jugador": "Carlos Tevez",
     "nivel": 1,
     "otro": {
      "club": "Juventus",
      "src": "escudos-pf/Italia/JUVENTUS.webp"
     },
     "monto": "€6.500.000",
     "anio": "2015/16"
    },
    {
     "id": "diego-maradona-de-argentinos-juniors",
     "jugador": "Diego Maradona",
     "nivel": 1,
     "otro": {
      "club": "Argentinos Juniors",
      "src": "escudos-pf/Argentina/Argentinos%20Jrs.webp"
     },
     "monto": "€4.000.000",
     "anio": "1980/81"
    },
    {
     "id": "martin-palermo-de-estudiantes-lp",
     "jugador": "Martín Palermo",
     "nivel": 1,
     "otro": {
      "club": "Estudiantes (LP)",
      "src": "escudos-pf/Argentina/ESTUDIANTES%20(LP).webp"
     },
     "monto": "€3.750.000",
     "anio": "1997/98"
    },
    {
     "id": "leandro-paredes-de-roma",
     "jugador": "Leandro Paredes",
     "nivel": 1,
     "otro": {
      "club": "Roma",
      "src": "escudos-pf/Italia/ROMA.webp"
     },
     "monto": "€3.000.000",
     "anio": "2025/26"
    },
    {
     "id": "walter-samuel-de-newell-s",
     "jugador": "Walter Samuel",
     "nivel": 1,
     "otro": {
      "club": "Newell's",
      "src": "escudos-pf/Argentina/NEWELL%C2%B4S.webp"
     },
     "monto": "€2.000.000",
     "anio": "1997/98"
    },
    {
     "id": "fernando-gago-de-valencia",
     "jugador": "Fernando Gago",
     "nivel": 1,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€1.700.000",
     "anio": "2013/14"
    },
    {
     "id": "sebastian-battaglia-de-villarreal",
     "jugador": "Sebastián Battaglia",
     "nivel": 1,
     "otro": {
      "club": "Villarreal",
      "src": "escudos-pf/Espa%C3%B1a/VILLAREAL.webp"
     },
     "monto": "€1.400.000",
     "anio": "2005/06"
    },
    {
     "id": "miguel-merentiel-de-palmeiras",
     "jugador": "Miguel Merentiel",
     "nivel": 1,
     "otro": {
      "club": "Palmeiras",
      "src": "escudos-pf/Brasil/PALMEIRAS.webp"
     },
     "monto": "€2.810.000",
     "anio": "2023/24"
    },
    {
     "id": "eduardo-salvio-de-benfica",
     "jugador": "Eduardo Salvio",
     "nivel": 2,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€7.000.000",
     "anio": "2019/20"
    },
    {
     "id": "marcelo-delgado-de-racing",
     "jugador": "Marcelo Delgado",
     "nivel": 2,
     "otro": {
      "club": "Racing",
      "src": "escudos-pf/Argentina/RACING%20CLUB.webp"
     },
     "monto": "€6.000.000",
     "anio": "1999/00"
    },
    {
     "id": "esteban-andrada-de-lanus",
     "jugador": "Esteban Andrada",
     "nivel": 2,
     "otro": {
      "club": "Lanús",
      "src": "escudos-pf/Argentina/LAN%C3%9AS.webp"
     },
     "monto": "€5.000.000",
     "anio": "2018/19"
    },
    {
     "id": "dario-benedetto-de-america",
     "jugador": "Darío Benedetto",
     "nivel": 2,
     "otro": {
      "club": "América",
      "src": "escudos-pf/M%C3%A9xico/AM%C3%89RICA.webp"
     },
     "monto": "€4.400.000",
     "anio": "2016/17"
    },
    {
     "id": "rodrigo-palacio-de-banfield",
     "jugador": "Rodrigo Palacio",
     "nivel": 2,
     "otro": {
      "club": "Banfield",
      "src": "escudos-pf/Argentina/BANFIELD.webp"
     },
     "monto": "€3.000.000",
     "anio": "2004/05"
    },
    {
     "id": "hugo-ibarra-de-colon",
     "jugador": "Hugo Ibarra",
     "nivel": 2,
     "otro": {
      "club": "Colón",
      "src": "escudos-pf/Argentina/Col%C3%B3n.webp"
     },
     "monto": "€2.800.000",
     "anio": "1998/99"
    },
    {
     "id": "nahitan-nandez-de-penarol",
     "jugador": "Nahitan Nández",
     "nivel": 2,
     "otro": {
      "club": "Peñarol",
      "src": "escudos-pf/Uruguay/PE%C3%91AROL.webp"
     },
     "monto": "€2.500.000",
     "anio": "2017/18"
    },
    {
     "id": "rolando-schiavi-de-argentinos-juniors",
     "jugador": "Rolando Schiavi",
     "nivel": 2,
     "otro": {
      "club": "Argentinos Juniors",
      "src": "escudos-pf/Argentina/Argentinos%20Jrs.webp"
     },
     "monto": "€1.550.000",
     "anio": "2001/02"
    },
    {
     "id": "alan-velasco-de-dallas",
     "jugador": "Alan Velasco",
     "nivel": 2,
     "otro": {
      "club": "Dallas",
      "src": "escudos-pf/MLS/DALLAS.webp"
     },
     "monto": "€9.600.000",
     "anio": "2024/25"
    },
    {
     "id": "lisandro-lopez-de-benfica",
     "jugador": "Lisandro López",
     "nivel": 2,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€3.000.000",
     "anio": "2019/20"
    },
    {
     "id": "ivan-marcone-de-cruz-azul",
     "jugador": "Iván Marcone",
     "nivel": 3,
     "otro": {
      "club": "Cruz Azul",
      "src": "escudos-pf/M%C3%A9xico/CRUZ%20AZUL.webp"
     },
     "monto": "€7.500.000",
     "anio": "2018/19"
    },
    {
     "id": "carlos-izquierdoz-de-santos-laguna",
     "jugador": "Carlos Izquierdoz",
     "nivel": 3,
     "otro": {
      "club": "Santos Laguna",
      "src": "escudos-pf/M%C3%A9xico/SANTOS%20LAGUNA.webp"
     },
     "monto": "€5.150.000",
     "anio": "2018/19"
    },
    {
     "id": "nicolas-lodeiro-de-corinthians",
     "jugador": "Nicolás Lodeiro",
     "nivel": 3,
     "otro": {
      "club": "Corinthians",
      "src": "escudos-pf/Brasil/CORINTHIANS.webp"
     },
     "monto": "€4.920.000",
     "anio": "2014/15"
    },
    {
     "id": "carlos-palacios-de-colo-colo",
     "jugador": "Carlos Palacios",
     "nivel": 3,
     "otro": {
      "club": "Colo-Colo",
      "src": "escudos-pf/Chile/COLO%20COLO.webp"
     },
     "monto": "€4.560.000",
     "anio": "2024/25"
    },
    {
     "id": "kevin-zenon-de-union",
     "jugador": "Kevin Zenón",
     "nivel": 3,
     "otro": {
      "club": "Unión",
      "src": "escudos-pf/Argentina/UNI%C3%93N.webp"
     },
     "monto": "€3.200.000",
     "anio": "2023/24"
    },
    {
     "id": "luis-advincula-de-rayo-vallecano",
     "jugador": "Luis Advíncula",
     "nivel": 3,
     "otro": {
      "club": "Rayo Vallecano",
      "src": "escudos-pf/Espa%C3%B1a/RAYO%20VALLECANO.webp"
     },
     "monto": "€2.200.000",
     "anio": "2021/22"
    },
    {
     "id": "pol-fernandez-de-cruz-azul",
     "jugador": "Pol Fernández",
     "nivel": 3,
     "otro": {
      "club": "Cruz Azul",
      "src": "escudos-pf/M%C3%A9xico/CRUZ%20AZUL.webp"
     },
     "monto": "€1.790.000",
     "anio": "2021/22"
    },
    {
     "id": "agustin-rossi-de-estudiantes-lp",
     "jugador": "Agustín Rossi",
     "nivel": 3,
     "otro": {
      "club": "Estudiantes (LP)",
      "src": "escudos-pf/Argentina/ESTUDIANTES%20(LP).webp"
     },
     "monto": "€1.300.000",
     "anio": "2016/17"
    },
    {
     "id": "ramon-abila-de-cruzeiro",
     "jugador": "Ramón Ábila",
     "nivel": 3,
     "otro": {
      "club": "Cruzeiro",
      "src": "escudos-pf/Brasil/CRUZEIRO.webp"
     },
     "monto": "€1.250.000",
     "anio": "2017/18"
    },
    {
     "id": "pablo-perez-de-malaga",
     "jugador": "Pablo Pérez",
     "nivel": 3,
     "otro": {
      "club": "Málaga",
      "src": "escudos-pf/Espa%C3%B1a/MALAGA.webp"
     },
     "monto": "€1.200.000",
     "anio": "2015/16"
    },
    {
     "id": "jan-hurtado-de-gimnasia",
     "jugador": "Jan Hurtado",
     "nivel": 4,
     "otro": {
      "club": "Gimnasia",
      "src": "escudos-pf/Argentina/GIMNASIA%20(LP).webp"
     },
     "monto": "€4.430.000",
     "anio": "2019/20"
    },
    {
     "id": "jorman-campuzano-de-atletico-nacional",
     "jugador": "Jorman Campuzano",
     "nivel": 4,
     "otro": {
      "club": "Atlético Nacional",
      "src": "escudos-pf/Colombia/Atl%C3%A9tico%20Nacional.webp"
     },
     "monto": "€3.500.000",
     "anio": "2018/19"
    },
    {
     "id": "sebastian-perez-de-atletico-nacional",
     "jugador": "Sebastián Pérez",
     "nivel": 4,
     "otro": {
      "club": "Atlético Nacional",
      "src": "escudos-pf/Colombia/Atl%C3%A9tico%20Nacional.webp"
     },
     "monto": "€2.500.000",
     "anio": "2016/17"
    },
    {
     "id": "juan-manuel-martinez-de-corinthians",
     "jugador": "Juan Manuel Martínez",
     "nivel": 4,
     "otro": {
      "club": "Corinthians",
      "src": "escudos-pf/Brasil/CORINTHIANS.webp"
     },
     "monto": "€2.450.000",
     "anio": "2012/13"
    },
    {
     "id": "paolo-goltz-de-america",
     "jugador": "Paolo Goltz",
     "nivel": 4,
     "otro": {
      "club": "América",
      "src": "escudos-pf/M%C3%A9xico/AM%C3%89RICA.webp"
     },
     "monto": "€2.200.000",
     "anio": "2017/18"
    },
    {
     "id": "mauro-zarate-de-watford",
     "jugador": "Mauro Zárate",
     "nivel": 4,
     "otro": {
      "club": "Watford",
      "src": "escudos-pf/Inglaterra/WATFORD.webp"
     },
     "monto": "€2.300.000",
     "anio": "2018/19"
    },
    {
     "id": "frank-fabra-de-independiente-medellin",
     "jugador": "Frank Fabra",
     "nivel": 4,
     "otro": {
      "club": "Independiente Medellín",
      "src": "escudos-pf/Colombia/INDEPENDIENTE%20MEDELLIN.webp"
     },
     "monto": "€1.390.000",
     "anio": "2015/16"
    },
    {
     "id": "agustin-orion-de-estudiantes-lp",
     "jugador": "Agustín Orión",
     "nivel": 4,
     "otro": {
      "club": "Estudiantes (LP)",
      "src": "escudos-pf/Argentina/ESTUDIANTES%20(LP).webp"
     },
     "monto": "€1.300.000",
     "anio": "2011/12"
    },
    {
     "id": "sebastian-villa-de-deportes-tolima",
     "jugador": "Sebastián Villa",
     "nivel": 4,
     "otro": {
      "club": "Deportes Tolima",
      "src": "escudos-pf/Colombia/DEPORTES%20TOLIMA.webp"
     },
     "monto": "€1.800.000",
     "anio": "2018/19"
    },
    {
     "id": "wilmar-barrios-de-deportes-tolima",
     "jugador": "Wilmar Barrios",
     "nivel": 4,
     "otro": {
      "club": "Deportes Tolima",
      "src": "escudos-pf/Colombia/DEPORTES%20TOLIMA.webp"
     },
     "monto": "€2.600.000",
     "anio": "2016/17"
    },
    {
     "id": "gino-peruzzi-de-catania",
     "jugador": "Gino Peruzzi",
     "nivel": 5,
     "otro": {
      "club": "Catania",
      "src": "escudos-pf/Italia/CATANIA.webp"
     },
     "monto": "€2.750.000",
     "anio": "2014/15"
    },
    {
     "id": "fernando-zuqui-de-godoy-cruz",
     "jugador": "Fernando Zuqui",
     "nivel": 5,
     "otro": {
      "club": "Godoy Cruz",
      "src": "escudos-pf/Argentina/GODOY%20CRUZ.webp"
     },
     "monto": "€2.600.000",
     "anio": "2016/17"
    },
    {
     "id": "damian-escudero-de-villarreal",
     "jugador": "Damián Escudero",
     "nivel": 5,
     "otro": {
      "club": "Villarreal",
      "src": "escudos-pf/Espa%C3%B1a/VILLAREAL.webp"
     },
     "monto": "€2.500.000",
     "anio": "2010/11"
    },
    {
     "id": "federico-carrizo-de-rosario-central",
     "jugador": "Federico Carrizo",
     "nivel": 5,
     "otro": {
      "club": "Rosario Central",
      "src": "escudos-pf/Argentina/ROSARIO%20CENTRAL.webp"
     },
     "monto": "€2.400.000",
     "anio": "2014/15"
    },
    {
     "id": "hugo-gatti-de-union",
     "jugador": "Hugo Gatti",
     "nivel": 5,
     "otro": {
      "club": "Unión",
      "src": "escudos-pf/Argentina/UNI%C3%93N.webp"
     },
     "monto": "600 MIL PESOS",
     "anio": "1976"
    },
    {
     "id": "jose-sanfilippo-de-san-lorenzo",
     "jugador": "José Sanfilippo",
     "nivel": 5,
     "otro": {
      "club": "San Lorenzo",
      "src": "escudos-pf/Argentina/SAN%20LORENZO.webp"
     },
     "monto": "25 MILLONES DE PESOS",
     "anio": "1963"
    },
    {
     "id": "antonio-barijho-de-huracan",
     "jugador": "Antonio Barijho",
     "nivel": 5,
     "otro": {
      "club": "Huracán",
      "src": "escudos-pf/Argentina/HURAC%C3%81N.webp"
     },
     "monto": "€1.780.000",
     "anio": "1998/99"
    },
    {
     "id": "sebastian-rambert-de-inter",
     "jugador": "Sebastián Rambert",
     "nivel": 5,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€2.470.000",
     "anio": "1996/97"
    },
    {
     "id": "fernando-caceres-de-real-zaragoza",
     "jugador": "Fernando Cáceres",
     "nivel": 5,
     "otro": {
      "club": "Real Zaragoza",
      "src": "escudos-pf/Espa%C3%B1a/Zaragoza.webp"
     },
     "monto": "€4.000.000",
     "anio": "1996/97"
    },
    {
     "id": "federico-insua-de-independiente",
     "jugador": "Federico Insúa",
     "nivel": 5,
     "otro": {
      "club": "Independiente",
      "src": "escudos-pf/Argentina/INDEPENDIENTE.webp"
     },
     "monto": "€2.480.000",
     "anio": "2005/06"
    }
   ]
  }
 },
 "banda-roja": {
  "club": {
   "club": "River Plate",
   "src": "escudos-pf/Argentina/RIVER.webp"
  },
  "ventas": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Fácil",
     "desc": "Los pases que todos recuerdan."
    },
    {
     "id": 2,
     "titulo": "Media-fácil",
     "desc": "Ídolos y ventas grandes de los últimos años."
    },
    {
     "id": 3,
     "titulo": "Media",
     "desc": "Hay que haberlos visto irse."
    },
    {
     "id": 4,
     "titulo": "Media-difícil",
     "desc": "Ventas que pasaron más desapercibidas."
    },
    {
     "id": 5,
     "titulo": "Difícil",
     "desc": "Salieron del club, y pocos se acuerdan a dónde."
    }
   ],
   "pases": [
    {
     "id": "franco-mastantuono-real-madrid",
     "jugador": "Franco Mastantuono",
     "nivel": 1,
     "otro": {
      "club": "Real Madrid",
      "src": "escudos-pf/Espa%C3%B1a/REAL%20MADRID.webp"
     },
     "monto": "€45.000.000",
     "anio": "2025/26"
    },
    {
     "id": "enzo-fernandez-benfica",
     "jugador": "Enzo Fernández",
     "nivel": 1,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€44.250.000",
     "anio": "2022/23"
    },
    {
     "id": "javier-saviola-barcelona",
     "jugador": "Javier Saviola",
     "nivel": 1,
     "otro": {
      "club": "Barcelona",
      "src": "escudos-pf/Espa%C3%B1a/BARCELONA.webp"
     },
     "monto": "€35.900.000",
     "anio": "2001/02"
    },
    {
     "id": "julian-alvarez-manchester-city",
     "jugador": "Julián Álvarez",
     "nivel": 1,
     "otro": {
      "club": "Manchester City",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20CITY.webp"
     },
     "monto": "€21.400.000",
     "anio": "2021/22"
    },
    {
     "id": "pablo-aimar-valencia",
     "jugador": "Pablo Aimar",
     "nivel": 1,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€21.250.000",
     "anio": "2000/01"
    },
    {
     "id": "gonzalo-higuain-real-madrid",
     "jugador": "Gonzalo Higuaín",
     "nivel": 1,
     "otro": {
      "club": "Real Madrid",
      "src": "escudos-pf/Espa%C3%B1a/REAL%20MADRID.webp"
     },
     "monto": "€12.000.000",
     "anio": "2006/07"
    },
    {
     "id": "ariel-ortega-valencia",
     "jugador": "Ariel Ortega",
     "nivel": 1,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€11.000.000",
     "anio": "1996/97"
    },
    {
     "id": "marcelo-gallardo-monaco",
     "jugador": "Marcelo Gallardo",
     "nivel": 1,
     "otro": {
      "club": "Mónaco",
      "src": "escudos-pf/Francia/M%C3%93NACO.webp"
     },
     "monto": "€8.000.000",
     "anio": "1999/00"
    },
    {
     "id": "radamel-falcao-porto",
     "jugador": "Radamel Falcao",
     "nivel": 1,
     "otro": {
      "club": "Porto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€5.430.000",
     "anio": "2009/10"
    },
    {
     "id": "claudio-echeverri-manchester-city",
     "jugador": "Claudio Echeverri",
     "nivel": 1,
     "otro": {
      "club": "Manchester City",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20CITY.webp"
     },
     "monto": "€18.500.000",
     "anio": "2023/24"
    },
    {
     "id": "lucas-beltran-fiorentina",
     "jugador": "Lucas Beltrán",
     "nivel": 2,
     "otro": {
      "club": "Fiorentina",
      "src": "escudos-pf/Italia/FIORENTINA.webp"
     },
     "monto": "€19.700.000",
     "anio": "2023/24"
    },
    {
     "id": "lucas-alario-bayer-leverkusen",
     "jugador": "Lucas Alario",
     "nivel": 2,
     "otro": {
      "club": "Bayer Leverkusen",
      "src": "escudos-pf/Alemania/BAYER%20LEVERKUSEN.webp"
     },
     "monto": "€19.000.000",
     "anio": "2017/18"
    },
    {
     "id": "exequiel-palacios-bayer-leverkusen",
     "jugador": "Exequiel Palacios",
     "nivel": 2,
     "otro": {
      "club": "Bayer Leverkusen",
      "src": "escudos-pf/Alemania/BAYER%20LEVERKUSEN.webp"
     },
     "monto": "€17.000.000",
     "anio": "2019/20"
    },
    {
     "id": "gonzalo-pity-martinez-atlanta-united",
     "jugador": "Gonzalo «Pity» Martínez",
     "nivel": 2,
     "otro": {
      "club": "Atlanta United",
      "src": "escudos-pf/MLS/ATLANTA%20UNITED.webp"
     },
     "monto": "€14.500.000",
     "anio": "2018/19"
    },
    {
     "id": "lucas-martinez-quarta-fiorentina",
     "jugador": "Lucas Martínez Quarta",
     "nivel": 2,
     "otro": {
      "club": "Fiorentina",
      "src": "escudos-pf/Italia/FIORENTINA.webp"
     },
     "monto": "€13.000.000",
     "anio": "2020/21"
    },
    {
     "id": "gonzalo-montiel-sevilla",
     "jugador": "Gonzalo Montiel",
     "nivel": 2,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€11.000.000",
     "anio": "2021/22"
    },
    {
     "id": "martin-demichelis-bayern-munich",
     "jugador": "Martín Demichelis",
     "nivel": 2,
     "otro": {
      "club": "Bayern Múnich",
      "src": "escudos-pf/Alemania/BAYERN%20M%C3%9CNICH.webp"
     },
     "monto": "€5.000.000",
     "anio": "2003/04"
    },
    {
     "id": "maxi-lopez-barcelona",
     "jugador": "Maxi López",
     "nivel": 2,
     "otro": {
      "club": "Barcelona",
      "src": "escudos-pf/Espa%C3%B1a/BARCELONA.webp"
     },
     "monto": "€6.500.000",
     "anio": "2004/05"
    },
    {
     "id": "javier-mascherano-corinthians",
     "jugador": "Javier Mascherano",
     "nivel": 2,
     "otro": {
      "club": "Corinthians",
      "src": "escudos-pf/Brasil/CORINTHIANS.webp"
     },
     "monto": "€11.800.000",
     "anio": "2005/06"
    },
    {
     "id": "hernan-crespo-parma",
     "jugador": "Hernán Crespo",
     "nivel": 2,
     "otro": {
      "club": "Parma",
      "src": "escudos-pf/Italia/PARMA.webp"
     },
     "monto": "€4.130.000",
     "anio": "1996/97"
    },
    {
     "id": "nicolas-de-la-cruz-flamengo",
     "jugador": "Nicolás de la Cruz",
     "nivel": 3,
     "otro": {
      "club": "Flamengo",
      "src": "escudos-pf/Brasil/FLAMENGO.webp"
     },
     "monto": "€14.500.000",
     "anio": "2023/24"
    },
    {
     "id": "esequiel-barco-spartak-moscu",
     "jugador": "Esequiel Barco",
     "nivel": 3,
     "otro": {
      "club": "Spartak Moscú",
      "src": null
     },
     "monto": "€14.000.000",
     "anio": "2024/25"
    },
    {
     "id": "lucas-ocampos-monaco",
     "jugador": "Lucas Ocampos",
     "nivel": 3,
     "otro": {
      "club": "Mónaco",
      "src": "escudos-pf/Francia/M%C3%93NACO.webp"
     },
     "monto": "€13.000.000",
     "anio": "2012/13"
    },
    {
     "id": "ramiro-funes-mori-everton",
     "jugador": "Ramiro Funes Mori",
     "nivel": 3,
     "otro": {
      "club": "Everton",
      "src": "escudos-pf/Inglaterra/EVERTON.webp"
     },
     "monto": "€12.200.000",
     "anio": "2015/16"
    },
    {
     "id": "pablo-solari-spartak-moscu",
     "jugador": "Pablo Solari",
     "nivel": 3,
     "otro": {
      "club": "Spartak Moscú",
      "src": null
     },
     "monto": "€10.000.000",
     "anio": "2024/25"
    },
    {
     "id": "juan-fernando-quintero-shenzhen",
     "jugador": "Juan Fernando Quintero",
     "nivel": 3,
     "otro": {
      "club": "Shenzhen",
      "src": "escudos-pf/Resto%20del%20mundo/SHENZHEN%20FC.webp"
     },
     "monto": "€5.900.000",
     "anio": "2020/21"
    },
    {
     "id": "mario-kempes-valencia",
     "jugador": "Mario Kempes",
     "nivel": 3,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€1.020.000",
     "anio": "1982/83"
    },
    {
     "id": "joaquin-freitas-flamengo",
     "jugador": "Joaquín Freitas",
     "nivel": 3,
     "otro": {
      "club": "Flamengo",
      "src": "escudos-pf/Brasil/FLAMENGO.webp"
     },
     "monto": "€8.000.000",
     "anio": "2026/27"
    },
    {
     "id": "erik-lamela-roma",
     "jugador": "Erik Lamela",
     "nivel": 3,
     "otro": {
      "club": "Roma",
      "src": "escudos-pf/Italia/ROMA.webp"
     },
     "monto": "€17.000.000",
     "anio": "2011/12"
    },
    {
     "id": "sebastian-driussi-zenit",
     "jugador": "Sebastián Driussi",
     "nivel": 3,
     "otro": {
      "club": "Zenit",
      "src": "escudos-pf/Resto%20del%20mundo/ZENIT.webp"
     },
     "monto": "€15.000.000",
     "anio": "2017/18"
    },
    {
     "id": "ariel-ortega-fenerbahce",
     "jugador": "Ariel Ortega",
     "nivel": 4,
     "otro": {
      "club": "Fenerbahçe",
      "src": "escudos-pf/Resto%20del%20mundo/FENERBAH%C3%87E.webp"
     },
     "monto": "€6.500.000",
     "anio": "2002/03"
    },
    {
     "id": "matias-kranevitter-atletico-de-madrid",
     "jugador": "Matías Kranevitter",
     "nivel": 4,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€6.000.000",
     "anio": "2015/16"
    },
    {
     "id": "manuel-lanzini-al-jazira",
     "jugador": "Manuel Lanzini",
     "nivel": 4,
     "otro": {
      "club": "Al-Jazira",
      "src": null
     },
     "monto": "€7.500.000",
     "anio": "2014/15"
    },
    {
     "id": "lucho-gonzalez-porto",
     "jugador": "Lucho González",
     "nivel": 4,
     "otro": {
      "club": "Porto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€10.250.000",
     "anio": "2005/06"
    },
    {
     "id": "andres-d-alessandro-wolfsburgo",
     "jugador": "Andrés D'Alessandro",
     "nivel": 4,
     "otro": {
      "club": "Wolfsburgo",
      "src": "escudos-pf/Alemania/WOLFSBURGO.webp"
     },
     "monto": "€9.500.000",
     "anio": "2003/04"
    },
    {
     "id": "matias-almeyda-sevilla",
     "jugador": "Matías Almeyda",
     "nivel": 4,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€7.700.000",
     "anio": "1996/97"
    },
    {
     "id": "marcelo-salas-lazio",
     "jugador": "Marcelo Salas",
     "nivel": 4,
     "otro": {
      "club": "Lazio",
      "src": "escudos-pf/Italia/LAZIO.webp"
     },
     "monto": "€17.500.000",
     "anio": "1998/99"
    },
    {
     "id": "fernando-cavenaghi-spartak-moscu",
     "jugador": "Fernando Cavenaghi",
     "nivel": 4,
     "otro": {
      "club": "Spartak Moscú",
      "src": null
     },
     "monto": "€8.600.000",
     "anio": "2004/05"
    },
    {
     "id": "juan-pablo-angel-aston-villa",
     "jugador": "Juan Pablo Ángel",
     "nivel": 4,
     "otro": {
      "club": "Aston Villa",
      "src": "escudos-pf/Inglaterra/ASTON%20VILLA.webp"
     },
     "monto": "€14.400.000",
     "anio": "2000/01"
    },
    {
     "id": "emanuel-mammana-lyon",
     "jugador": "Emanuel Mammana",
     "nivel": 5,
     "otro": {
      "club": "Lyon",
      "src": "escudos-pf/Francia/OLYMPIQUE%20LYON.webp"
     },
     "monto": "€8.000.000",
     "anio": "2016/17"
    },
    {
     "id": "diego-placente-bayer-leverkusen",
     "jugador": "Diego Placente",
     "nivel": 5,
     "otro": {
      "club": "Bayer Leverkusen",
      "src": "escudos-pf/Alemania/BAYER%20LEVERKUSEN.webp"
     },
     "monto": "€7.300.000",
     "anio": "2000/01"
    },
    {
     "id": "claudio-caniggia-hellas-verona",
     "jugador": "Claudio Caniggia",
     "nivel": 5,
     "otro": {
      "club": "Hellas Verona",
      "src": "escudos-pf/Italia/HELLAS%20VERONA.webp"
     },
     "monto": "€1.550.000",
     "anio": "1988/89"
    },
    {
     "id": "ramon-diaz-napoli",
     "jugador": "Ramón Díaz",
     "nivel": 5,
     "otro": {
      "club": "Napoli",
      "src": "escudos-pf/Italia/NAPOLI.webp"
     },
     "monto": "€1.130.000",
     "anio": "1982/83"
    },
    {
     "id": "giovanni-simeone-genoa",
     "jugador": "Giovanni Simeone",
     "nivel": 5,
     "otro": {
      "club": "Genoa",
      "src": "escudos-pf/Italia/GENOA.webp"
     },
     "monto": "€5.100.000",
     "anio": "2016/17"
    },
    {
     "id": "juan-pablo-sorin-cruzeiro",
     "jugador": "Juan Pablo Sorín",
     "nivel": 5,
     "otro": {
      "club": "Cruzeiro",
      "src": "escudos-pf/Brasil/CRUZEIRO.webp"
     },
     "monto": "€5.000.000",
     "anio": "1999/00"
    },
    {
     "id": "marco-ruben-villarreal",
     "jugador": "Marco Ruben",
     "nivel": 5,
     "otro": {
      "club": "Villarreal",
      "src": "escudos-pf/Espa%C3%B1a/VILLAREAL.webp"
     },
     "monto": "€4.800.000",
     "anio": "2007/08"
    },
    {
     "id": "juan-pablo-carrizo-lazio",
     "jugador": "Juan Pablo Carrizo",
     "nivel": 5,
     "otro": {
      "club": "Lazio",
      "src": "escudos-pf/Italia/LAZIO.webp"
     },
     "monto": "€7.500.000",
     "anio": "2008/09"
    },
    {
     "id": "fernando-belluschi-olympiacos",
     "jugador": "Fernando Belluschi",
     "nivel": 5,
     "otro": {
      "club": "Olympiacos",
      "src": "escudos-pf/Resto%20del%20mundo/OLYMPIACOS.webp"
     },
     "monto": "€7.400.000",
     "anio": "2007/08"
    }
   ]
  },
  "compras": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Fácil",
     "desc": "Las llegadas que todos recuerdan."
    },
    {
     "id": 2,
     "titulo": "Media-fácil",
     "desc": "Refuerzos grandes de los últimos años."
    },
    {
     "id": 3,
     "titulo": "Media",
     "desc": "Hay que acordarse de dónde vinieron."
    },
    {
     "id": 4,
     "titulo": "Media-difícil",
     "desc": "Llegadas que pasaron más desapercibidas, y algunas de otra época."
    },
    {
     "id": 5,
     "titulo": "Difícil",
     "desc": "Compras que casi nadie tiene presentes, con montos de su época."
    }
   ],
   "pases": [
    {
     "id": "thiago-almada-de-atletico-de-madrid",
     "jugador": "Thiago Almada",
     "nivel": 1,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€20.000.000",
     "anio": "2026/27"
    },
    {
     "id": "angel-correa-de-tigres",
     "jugador": "Ángel Correa",
     "nivel": 1,
     "otro": {
      "club": "Tigres",
      "src": "escudos-pf/M%C3%A9xico/TIGRES.webp"
     },
     "monto": "€13.200.000",
     "anio": "2026/27"
    },
    {
     "id": "gonzalo-montiel-de-sevilla",
     "jugador": "Gonzalo Montiel",
     "nivel": 1,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€4.500.000",
     "anio": "2024/25"
    },
    {
     "id": "juan-fernando-quintero-de-porto",
     "jugador": "Juan Fernando Quintero",
     "nivel": 1,
     "otro": {
      "club": "Porto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€3.750.000",
     "anio": "2018/19"
    },
    {
     "id": "enzo-perez-de-valencia",
     "jugador": "Enzo Pérez",
     "nivel": 1,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€2.500.000",
     "anio": "2017/18"
    },
    {
     "id": "lucas-pratto-de-sao-paulo",
     "jugador": "Lucas Pratto",
     "nivel": 1,
     "otro": {
      "club": "São Paulo",
      "src": "escudos-pf/Brasil/SAO%20PAULO.webp"
     },
     "monto": "€11.500.000",
     "anio": "2017/18"
    },
    {
     "id": "gonzalo-pity-martinez-de-huracan",
     "jugador": "Gonzalo «Pity» Martínez",
     "nivel": 1,
     "otro": {
      "club": "Huracán",
      "src": "escudos-pf/Argentina/HURAC%C3%81N.webp"
     },
     "monto": "€4.000.000",
     "anio": "2014/15"
    },
    {
     "id": "nacho-fernandez-de-gimnasia",
     "jugador": "Nacho Fernández",
     "nivel": 1,
     "otro": {
      "club": "Gimnasia",
      "src": "escudos-pf/Argentina/GIMNASIA%20(LP).webp"
     },
     "monto": "€2.000.000",
     "anio": "2015/16"
    },
    {
     "id": "esequiel-barco-de-atlanta-united",
     "jugador": "Esequiel Barco",
     "nivel": 2,
     "otro": {
      "club": "Atlanta United",
      "src": "escudos-pf/MLS/ATLANTA%20UNITED.webp"
     },
     "monto": "€10.000.000",
     "anio": "2023/24"
    },
    {
     "id": "sebastian-driussi-de-austin",
     "jugador": "Sebastián Driussi",
     "nivel": 2,
     "otro": {
      "club": "Austin",
      "src": "escudos-pf/MLS/AUSTIN%20FC.webp"
     },
     "monto": "€9.750.000",
     "anio": "2024/25"
    },
    {
     "id": "maximiliano-salas-de-racing",
     "jugador": "Maximiliano Salas",
     "nivel": 2,
     "otro": {
      "club": "Racing",
      "src": "escudos-pf/Argentina/RACING%20CLUB.webp"
     },
     "monto": "€8.000.000",
     "anio": "2025/26"
    },
    {
     "id": "lucas-martinez-quarta-de-fiorentina",
     "jugador": "Lucas Martínez Quarta",
     "nivel": 2,
     "otro": {
      "club": "Fiorentina",
      "src": "escudos-pf/Italia/FIORENTINA.webp"
     },
     "monto": "€7.000.000",
     "anio": "2024/25"
    },
    {
     "id": "german-pezzella-de-real-betis",
     "jugador": "Germán Pezzella",
     "nivel": 2,
     "otro": {
      "club": "Real Betis",
      "src": "escudos-pf/Espa%C3%B1a/REAL%20BETIS.webp"
     },
     "monto": "€4.500.000",
     "anio": "2024/25"
    },
    {
     "id": "franco-armani-de-atletico-nacional",
     "jugador": "Franco Armani",
     "nivel": 2,
     "otro": {
      "club": "Atlético Nacional",
      "src": "escudos-pf/Colombia/Atl%C3%A9tico%20Nacional.webp"
     },
     "monto": "€3.150.000",
     "anio": "2017/18"
    },
    {
     "id": "marcelo-salas-de-universidad-de-chile",
     "jugador": "Marcelo Salas",
     "nivel": 2,
     "otro": {
      "club": "Universidad de Chile",
      "src": "escudos-pf/Chile/Universidad%20DE%20CHILE.webp"
     },
     "monto": "€2.700.000",
     "anio": "1996/97"
    },
    {
     "id": "lucas-alario-de-colon",
     "jugador": "Lucas Alario",
     "nivel": 2,
     "otro": {
      "club": "Colón",
      "src": "escudos-pf/Argentina/Col%C3%B3n.webp"
     },
     "monto": "€2.000.000",
     "anio": "2015/16"
    },
    {
     "id": "tobias-andrada-de-velez",
     "jugador": "Tobías Andrada",
     "nivel": 2,
     "otro": {
      "club": "Vélez",
      "src": "escudos-pf/Argentina/V%C3%89LEZ.webp"
     },
     "monto": "€5.500.000",
     "anio": "2026/27"
    },
    {
     "id": "mario-kempes-de-valencia",
     "jugador": "Mario Kempes",
     "nivel": 3,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€1.800.000",
     "anio": "1980/81"
    },
    {
     "id": "ariel-ortega-de-newell-s",
     "jugador": "Ariel Ortega",
     "nivel": 3,
     "otro": {
      "club": "Newell's",
      "src": "escudos-pf/Argentina/NEWELL%C2%B4S.webp"
     },
     "monto": "€1.350.000",
     "anio": "2006/07"
    },
    {
     "id": "rafael-santos-borre-de-atletico-de-madrid",
     "jugador": "Rafael Santos Borré",
     "nivel": 3,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€3.500.000",
     "anio": "2017/18"
    },
    {
     "id": "facundo-colidio-de-inter",
     "jugador": "Facundo Colidio",
     "nivel": 3,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€4.400.000",
     "anio": "2023/24"
    },
    {
     "id": "leonardo-ponzio-de-real-zaragoza",
     "jugador": "Leonardo Ponzio",
     "nivel": 3,
     "otro": {
      "club": "Real Zaragoza",
      "src": "escudos-pf/Espa%C3%B1a/Zaragoza.webp"
     },
     "monto": "€4.000.000",
     "anio": "2006/07"
    },
    {
     "id": "miguel-borja-de-junior",
     "jugador": "Miguel Borja",
     "nivel": 3,
     "otro": {
      "club": "Junior",
      "src": "escudos-pf/Colombia/JUNIOR.webp"
     },
     "monto": "€6.700.000",
     "anio": "2022/23"
    },
    {
     "id": "ariel-ortega-de-parma",
     "jugador": "Ariel Ortega",
     "nivel": 3,
     "otro": {
      "club": "Parma",
      "src": "escudos-pf/Italia/PARMA.webp"
     },
     "monto": "€5.000.000",
     "anio": "2000/01"
    },
    {
     "id": "ignacio-scocco-de-newell-s",
     "jugador": "Ignacio Scocco",
     "nivel": 3,
     "otro": {
      "club": "Newell's",
      "src": "escudos-pf/Argentina/NEWELL%C2%B4S.webp"
     },
     "monto": "€2.600.000",
     "anio": "2017/18"
    },
    {
     "id": "javier-pinola-de-rosario-central",
     "jugador": "Javier Pinola",
     "nivel": 3,
     "otro": {
      "club": "Rosario Central",
      "src": "escudos-pf/Argentina/ROSARIO%20CENTRAL.webp"
     },
     "monto": "€1.350.000",
     "anio": "2017/18"
    },
    {
     "id": "nicolas-de-la-cruz-de-liverpool-uruguay",
     "jugador": "Nicolás de la Cruz",
     "nivel": 4,
     "otro": {
      "club": "Liverpool (Uruguay)",
      "src": "escudos-pf/Uruguay/LIVERPOOL.webp"
     },
     "monto": "€12.500.000",
     "anio": "2017/18"
    },
    {
     "id": "rodrigo-mora-de-benfica",
     "jugador": "Rodrigo Mora",
     "nivel": 4,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€3.500.000",
     "anio": "2013/14"
    },
    {
     "id": "matias-suarez-de-belgrano",
     "jugador": "Matías Suárez",
     "nivel": 4,
     "otro": {
      "club": "Belgrano",
      "src": "escudos-pf/Argentina/BELGRANO%20(C).webp"
     },
     "monto": "€2.700.000",
     "anio": "2018/19"
    },
    {
     "id": "milton-casco-de-newell-s",
     "jugador": "Milton Casco",
     "nivel": 4,
     "otro": {
      "club": "Newell's",
      "src": "escudos-pf/Argentina/NEWELL%C2%B4S.webp"
     },
     "monto": "€2.650.000",
     "anio": "2015/16"
    },
    {
     "id": "teofilo-gutierrez-de-cruz-azul",
     "jugador": "Teófilo Gutiérrez",
     "nivel": 4,
     "otro": {
      "club": "Cruz Azul",
      "src": "escudos-pf/M%C3%A9xico/CRUZ%20AZUL.webp"
     },
     "monto": "€4.800.000",
     "anio": "2013/14"
    },
    {
     "id": "enzo-francescoli-de-montevideo-wanderers",
     "jugador": "Enzo Francescoli",
     "nivel": 4,
     "otro": {
      "club": "Montevideo Wanderers",
      "src": "escudos-pf/Uruguay/MONTEVIDEO%20WANDERERS.webp"
     },
     "monto": "310.000 DÓLARES",
     "anio": "1983"
    },
    {
     "id": "daniel-passarella-de-sarmiento-junin",
     "jugador": "Daniel Passarella",
     "nivel": 4,
     "otro": {
      "club": "Sarmiento (Junín)",
      "src": "escudos-pf/Argentina/SARMIENTO.webp"
     },
     "monto": "12 MILLONES DE PESOS",
     "anio": "1974"
    },
    {
     "id": "bruno-zuculini-de-hellas-verona",
     "jugador": "Bruno Zuculini",
     "nivel": 4,
     "otro": {
      "club": "Hellas Verona",
      "src": "escudos-pf/Italia/HELLAS%20VERONA.webp"
     },
     "monto": "€3.250.000",
     "anio": "2017/18"
    },
    {
     "id": "jorge-carrascal-de-karpaty-lviv",
     "jugador": "Jorge Carrascal",
     "nivel": 4,
     "otro": {
      "club": "Karpaty Lviv",
      "src": null
     },
     "monto": "€2.500.000",
     "anio": "2019/20"
    },
    {
     "id": "fernando-belluschi-de-newell-s",
     "jugador": "Fernando Belluschi",
     "nivel": 5,
     "otro": {
      "club": "Newell's",
      "src": "escudos-pf/Argentina/NEWELL%C2%B4S.webp"
     },
     "monto": "€3.920.000",
     "anio": "2006/07"
    },
    {
     "id": "marco-ruben-de-rosario-central",
     "jugador": "Marco Ruben",
     "nivel": 5,
     "otro": {
      "club": "Rosario Central",
      "src": "escudos-pf/Argentina/ROSARIO%20CENTRAL.webp"
     },
     "monto": "€3.800.000",
     "anio": "2006/07"
    },
    {
     "id": "marcelo-larrondo-de-rosario-central",
     "jugador": "Marcelo Larrondo",
     "nivel": 5,
     "otro": {
      "club": "Rosario Central",
      "src": "escudos-pf/Argentina/ROSARIO%20CENTRAL.webp"
     },
     "monto": "€3.000.000",
     "anio": "2016/17"
    },
    {
     "id": "roberto-trotta-de-roma",
     "jugador": "Roberto Trotta",
     "nivel": 5,
     "otro": {
      "club": "Roma",
      "src": "escudos-pf/Italia/ROMA.webp"
     },
     "monto": "€2.000.000",
     "anio": "1997/98"
    },
    {
     "id": "juan-antonio-pizzi-de-barcelona",
     "jugador": "Juan Antonio Pizzi",
     "nivel": 5,
     "otro": {
      "club": "Barcelona",
      "src": "escudos-pf/Espa%C3%B1a/BARCELONA.webp"
     },
     "monto": "€3.000.000",
     "anio": "1998/99"
    },
    {
     "id": "ubaldo-fillol-de-racing",
     "jugador": "Ubaldo Fillol",
     "nivel": 5,
     "otro": {
      "club": "Racing",
      "src": "escudos-pf/Argentina/RACING%20CLUB.webp"
     },
     "monto": "60 MILLONES DE PESOS",
     "anio": "1973"
    },
    {
     "id": "carlos-peucelle-de-sportivo-buenos-aires",
     "jugador": "Carlos Peucelle",
     "nivel": 5,
     "otro": {
      "club": "Sportivo Buenos Aires",
      "src": "escudos-pf/Argentina/SPORTIVO%20BUENOS%20AIRES.webp"
     },
     "monto": "10.000 PESOS",
     "anio": "1931"
    },
    {
     "id": "bernabe-ferreyra-de-tigre",
     "jugador": "Bernabé Ferreyra",
     "nivel": 5,
     "otro": {
      "club": "Tigre",
      "src": "escudos-pf/Argentina/TIGRE.webp"
     },
     "monto": "35.000 PESOS",
     "anio": "1932"
    }
   ]
  }
 },
 "el-ciclon": {
  "club": {
   "club": "San Lorenzo",
   "src": "escudos-pf/Argentina/SAN%20LORENZO.webp"
  },
  "ventas": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Fácil",
     "desc": "Los pases que todos recuerdan."
    },
    {
     "id": 2,
     "titulo": "Media-fácil",
     "desc": "Ídolos y ventas grandes de los últimos años."
    },
    {
     "id": 3,
     "titulo": "Media",
     "desc": "Hay que haberlos visto irse."
    },
    {
     "id": 4,
     "titulo": "Media-difícil",
     "desc": "Ventas que pasaron más desapercibidas."
    },
    {
     "id": 5,
     "titulo": "Difícil",
     "desc": "Salieron del club, y pocos se acuerdan a dónde."
    }
   ],
   "pases": [
    {
     "id": "angel-correa-atletico-de-madrid",
     "jugador": "Ángel Correa",
     "nivel": 1,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€10.500.000",
     "anio": "2014/15"
    },
    {
     "id": "ezequiel-lavezzi-napoli",
     "jugador": "Ezequiel Lavezzi",
     "nivel": 1,
     "otro": {
      "club": "Napoli",
      "src": "escudos-pf/Italia/NAPOLI.webp"
     },
     "monto": "€5.600.000",
     "anio": "2007/08"
    },
    {
     "id": "ivan-cordoba-inter",
     "jugador": "Iván Córdoba",
     "nivel": 1,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€14.000.000",
     "anio": "1999/00"
    },
    {
     "id": "sebastian-loco-abreu-deportivo-la-coruna",
     "jugador": "Sebastián «Loco» Abreu",
     "nivel": 1,
     "otro": {
      "club": "Deportivo La Coruña",
      "src": "escudos-pf/Espa%C3%B1a/DEPORTIVO%20LA%20CORU%C3%91A.webp"
     },
     "monto": "€10.500.000",
     "anio": "1997/98"
    },
    {
     "id": "pablo-zabaleta-espanyol",
     "jugador": "Pablo Zabaleta",
     "nivel": 1,
     "otro": {
      "club": "Espanyol",
      "src": "escudos-pf/Espa%C3%B1a/ESPANYOL.webp"
     },
     "monto": "€3.500.000",
     "anio": "2005/06"
    },
    {
     "id": "andres-dalessandro-internacional",
     "jugador": "Andrés D'Alessandro",
     "nivel": 1,
     "otro": {
      "club": "Internacional",
      "src": "escudos-pf/Brasil/INTERNACIONAL.webp"
     },
     "monto": "€4.400.000",
     "anio": "2008/09"
    },
    {
     "id": "alejandro-papu-gomez-catania",
     "jugador": "Alejandro «Papu» Gómez",
     "nivel": 1,
     "otro": {
      "club": "Catania",
      "src": "escudos-pf/Italia/CATANIA.webp"
     },
     "monto": "€2.500.000",
     "anio": "2010/11"
    },
    {
     "id": "leandro-romagnoli-veracruz",
     "jugador": "Leandro Romagnoli",
     "nivel": 1,
     "otro": {
      "club": "Veracruz",
      "src": "escudos-pf/M%C3%A9xico/VERACRUZ.webp"
     },
     "monto": "€2.500.000",
     "anio": "2004/05"
    },
    {
     "id": "marcos-senesi-feyenoord",
     "jugador": "Marcos Senesi",
     "nivel": 1,
     "otro": {
      "club": "Feyenoord",
      "src": "escudos-pf/Holanda/FEYENOORD.webp"
     },
     "monto": "€7.000.000",
     "anio": "2019/20"
    },
    {
     "id": "agustin-giay-palmeiras",
     "jugador": "Agustín Giay",
     "nivel": 1,
     "otro": {
      "club": "Palmeiras",
      "src": "escudos-pf/Brasil/PALMEIRAS.webp"
     },
     "monto": "€7.000.000",
     "anio": "2024/25"
    },
    {
     "id": "adolfo-gaich-cska-moscu",
     "jugador": "Adolfo Gaich",
     "nivel": 2,
     "otro": {
      "club": "CSKA Moscú",
      "src": null
     },
     "monto": "€8.500.000",
     "anio": "2020/21"
    },
    {
     "id": "ezequiel-pocho-cerutti-al-hilal",
     "jugador": "Ezequiel «Pocho» Cerutti",
     "nivel": 2,
     "otro": {
      "club": "Al-Hilal",
      "src": "escudos-pf/Resto%20del%20mundo/AL%20HILAL.webp"
     },
     "monto": "€4.000.000",
     "anio": "2017/18"
    },
    {
     "id": "ezequiel-chimy-avila-osasuna",
     "jugador": "Ezequiel «Chimy» Ávila",
     "nivel": 2,
     "otro": {
      "club": "Osasuna",
      "src": "escudos-pf/Espa%C3%B1a/OSASUNA.webp"
     },
     "monto": "€2.700.000",
     "anio": "2019/20"
    },
    {
     "id": "walter-kannemann-atlas",
     "jugador": "Walter Kannemann",
     "nivel": 2,
     "otro": {
      "club": "Atlas",
      "src": "escudos-pf/M%C3%A9xico/ATLAS.webp"
     },
     "monto": "€820.000",
     "anio": "2014/15"
    },
    {
     "id": "santiago-gentiletti-lazio",
     "jugador": "Santiago Gentiletti",
     "nivel": 2,
     "otro": {
      "club": "Lazio",
      "src": "escudos-pf/Italia/LAZIO.webp"
     },
     "monto": "€750.000",
     "anio": "2014/15"
    },
    {
     "id": "julio-buffarini-sao-paulo",
     "jugador": "Julio Buffarini",
     "nivel": 2,
     "otro": {
      "club": "São Paulo",
      "src": "escudos-pf/Brasil/SAO%20PAULO.webp"
     },
     "monto": "€1.800.000",
     "anio": "2016/17"
    },
    {
     "id": "walter-montillo-universidad-de-chile",
     "jugador": "Walter Montillo",
     "nivel": 2,
     "otro": {
      "club": "Universidad de Chile",
      "src": "escudos-pf/Chile/Universidad%20DE%20CHILE.webp"
     },
     "monto": "€700.000",
     "anio": "2007/08"
    },
    {
     "id": "agustin-orion-estudiantes-lp",
     "jugador": "Agustín Orión",
     "nivel": 2,
     "otro": {
      "club": "Estudiantes LP",
      "src": "escudos-pf/Argentina/ESTUDIANTES%20(LP).webp"
     },
     "monto": "€500.000",
     "anio": "2009/10"
    },
    {
     "id": "adam-bareiro-river-plate",
     "jugador": "Adam Bareiro",
     "nivel": 2,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€4.200.000",
     "anio": "2024/25"
    },
    {
     "id": "juan-ramirez-boca-juniors",
     "jugador": "Juan Ramírez",
     "nivel": 2,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€2.530.000",
     "anio": "2021/22"
    },
    {
     "id": "agustin-martegani-boca-juniors",
     "jugador": "Agustín Martegani",
     "nivel": 3,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€2.400.000",
     "anio": "2024/25"
    },
    {
     "id": "emanuel-mas-trabzonspor",
     "jugador": "Emanuel Mas",
     "nivel": 3,
     "otro": {
      "club": "Trabzonspor",
      "src": "escudos-pf/Resto%20del%20mundo/TRABZONSPOR.webp"
     },
     "monto": "€1.500.000",
     "anio": "2016/17"
    },
    {
     "id": "sebastian-blanco-portland",
     "jugador": "Sebastián Blanco",
     "nivel": 3,
     "otro": {
      "club": "Portland",
      "src": "escudos-pf/MLS/PORTLAND%20TIMBERS.webp"
     },
     "monto": "€4.550.000",
     "anio": "2016/17"
    },
    {
     "id": "alan-ruiz-sporting-cp",
     "jugador": "Alan Ruiz",
     "nivel": 3,
     "otro": {
      "club": "Sporting CP",
      "src": "escudos-pf/Portugal/SPORTING%20LISBOA.webp"
     },
     "monto": "€4.840.000",
     "anio": "2016/17"
    },
    {
     "id": "martin-cauteruccio-cruz-azul",
     "jugador": "Martín Cauteruccio",
     "nivel": 3,
     "otro": {
      "club": "Cruz Azul",
      "src": "escudos-pf/M%C3%A9xico/CRUZ%20AZUL.webp"
     },
     "monto": "€4.700.000",
     "anio": "2016/17"
    },
    {
     "id": "piris-da-motta-flamengo",
     "jugador": "Piris da Motta",
     "nivel": 3,
     "otro": {
      "club": "Flamengo",
      "src": "escudos-pf/Brasil/FLAMENGO.webp"
     },
     "monto": "€3.000.000",
     "anio": "2018/19"
    },
    {
     "id": "leonardo-ulloa-castellon",
     "jugador": "Leonardo Ulloa",
     "nivel": 3,
     "otro": {
      "club": "Castellón",
      "src": "escudos-pf/Espa%C3%B1a/CASTELL%C3%93N.webp"
     },
     "monto": "€650.000",
     "anio": "2008/09"
    },
    {
     "id": "bernardo-romeo-hamburgo",
     "jugador": "Bernardo Romeo",
     "nivel": 3,
     "otro": {
      "club": "Hamburgo",
      "src": "escudos-pf/Alemania/HAMBURGO%20SV.webp"
     },
     "monto": "€5.620.000",
     "anio": "2001/02"
    },
    {
     "id": "gonzalo-rodriguez-villarreal",
     "jugador": "Gonzalo Rodríguez",
     "nivel": 3,
     "otro": {
      "club": "Villarreal",
      "src": "escudos-pf/Espa%C3%B1a/VILLAREAL.webp"
     },
     "monto": "€2.500.000",
     "anio": "2004/05"
    },
    {
     "id": "gonzalo-bergessio-saint-etienne",
     "jugador": "Gonzalo Bergessio",
     "nivel": 3,
     "otro": {
      "club": "Saint-Étienne",
      "src": "escudos-pf/Francia/SAINT%20%C3%89TIENNE.webp"
     },
     "monto": "€6.200.000",
     "anio": "2009/10"
    },
    {
     "id": "matias-palacios-basilea",
     "jugador": "Matías Palacios",
     "nivel": 4,
     "otro": {
      "club": "Basilea",
      "src": "escudos-pf/Resto%20del%20mundo/BASILEA.webp"
     },
     "monto": "€5.230.000",
     "anio": "2020/21"
    },
    {
     "id": "nicolas-fernandez-mercau-elche",
     "jugador": "Nicolás Fernández Mercau",
     "nivel": 4,
     "otro": {
      "club": "Elche",
      "src": "escudos-pf/Espa%C3%B1a/ELCHE.webp"
     },
     "monto": "€4.000.000",
     "anio": "2022/23"
    },
    {
     "id": "orlando-gill-lille",
     "jugador": "Orlando Gill",
     "nivel": 4,
     "otro": {
      "club": "Lille",
      "src": "escudos-pf/Francia/LILLE.webp"
     },
     "monto": "€3.600.000",
     "anio": "2026/27"
    },
    {
     "id": "federico-gattoni-sevilla",
     "jugador": "Federico Gattoni",
     "nivel": 4,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€1.400.000",
     "anio": "2022/23"
    },
    {
     "id": "paulo-diaz-al-ahli",
     "jugador": "Paulo Díaz",
     "nivel": 4,
     "otro": {
      "club": "Al-Ahli",
      "src": null
     },
     "monto": "€2.630.000",
     "anio": "2018/19"
    },
    {
     "id": "pablo-barrientos-fc-moscu",
     "jugador": "Pablo Barrientos",
     "nivel": 4,
     "otro": {
      "club": "FC Moscú",
      "src": null
     },
     "monto": "€3.000.000",
     "anio": "2006/07"
    },
    {
     "id": "jonathan-bottinelli-sampdoria",
     "jugador": "Jonathan Bottinelli",
     "nivel": 4,
     "otro": {
      "club": "Sampdoria",
      "src": "escudos-pf/Italia/SAMPDORIA.webp"
     },
     "monto": "€2.600.000",
     "anio": "2008/09"
    },
    {
     "id": "cristian-chavez-napoli",
     "jugador": "Cristian Chávez",
     "nivel": 4,
     "otro": {
      "club": "Napoli",
      "src": "escudos-pf/Italia/NAPOLI.webp"
     },
     "monto": "€1.300.000",
     "anio": "2011/12"
    },
    {
     "id": "gaston-fernandez-tigres",
     "jugador": "Gastón Fernández",
     "nivel": 4,
     "otro": {
      "club": "Tigres",
      "src": "escudos-pf/M%C3%A9xico/TIGRES.webp"
     },
     "monto": "€2.800.000",
     "anio": "2007/08"
    },
    {
     "id": "andres-herrera-river-plate",
     "jugador": "Andrés Herrera",
     "nivel": 4,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€2.200.000",
     "anio": "2021/22"
    },
    {
     "id": "federico-lussenhoff-tenerife",
     "jugador": "Federico Lussenhoff",
     "nivel": 5,
     "otro": {
      "club": "Tenerife",
      "src": "escudos-pf/Espa%C3%B1a/TENERIFE.webp"
     },
     "monto": "€4.500.000",
     "anio": "1998/99"
    },
    {
     "id": "ricardo-veron-reggina",
     "jugador": "Ricardo Verón",
     "nivel": 5,
     "otro": {
      "club": "Reggina",
      "src": "escudos-pf/Italia/REGGINA.webp"
     },
     "monto": "€2.000.000",
     "anio": "2000/01"
    },
    {
     "id": "pablo-pintos-getafe",
     "jugador": "Pablo Pintos",
     "nivel": 5,
     "otro": {
      "club": "Getafe",
      "src": "escudos-pf/Espa%C3%B1a/GETAFE.webp"
     },
     "monto": "€1.400.000",
     "anio": "2010/11"
    },
    {
     "id": "walter-acevedo-metalist",
     "jugador": "Walter Acevedo",
     "nivel": 5,
     "otro": {
      "club": "Metalist Járkov",
      "src": null
     },
     "monto": "€1.730.000",
     "anio": "2008/09"
    },
    {
     "id": "cristian-ledesma-olympiacos",
     "jugador": "Cristian Ledesma",
     "nivel": 5,
     "otro": {
      "club": "Olympiacos",
      "src": "escudos-pf/Resto%20del%20mundo/OLYMPIACOS.webp"
     },
     "monto": "€1.700.000",
     "anio": "2007/08"
    },
    {
     "id": "leonardo-rodriguez-marsella",
     "jugador": "Leonardo Rodríguez",
     "nivel": 5,
     "otro": {
      "club": "Marsella",
      "src": "escudos-pf/Francia/OLYMPIQUE%20MARSELLA.webp"
     },
     "monto": "€1.500.000",
     "anio": "1991/92"
    },
    {
     "id": "jose-sanfilippo-boca-juniors",
     "jugador": "José Sanfilippo",
     "nivel": 5,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "25 MILLONES DE PESOS M/N",
     "anio": "1963"
    },
    {
     "id": "rodolfo-lobo-fischer-botafogo",
     "jugador": "Rodolfo «Lobo» Fischer",
     "nivel": 5,
     "otro": {
      "club": "Botafogo",
      "src": "escudos-pf/Brasil/BOTAFOGO.webp"
     },
     "monto": "1 MILLÓN DE CRUZEIROS",
     "anio": "1972"
    },
    {
     "id": "hector-scotta-sevilla",
     "jugador": "Héctor Scotta",
     "nivel": 5,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "330 MIL DÓLARES",
     "anio": "1976"
    },
    {
     "id": "walter-perazzo-boca-juniors",
     "jugador": "Walter Perazzo",
     "nivel": 5,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "200 MIL DÓLARES",
     "anio": "1988"
    }
   ]
  },
  "compras": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Fácil",
     "desc": "Las llegadas que todos recuerdan."
    },
    {
     "id": 2,
     "titulo": "Media-fácil",
     "desc": "Refuerzos grandes de los últimos años."
    },
    {
     "id": 3,
     "titulo": "Media",
     "desc": "Hay que acordarse de dónde vinieron."
    },
    {
     "id": 4,
     "titulo": "Media-difícil",
     "desc": "Llegadas que pasaron más desapercibidas, y algunas de otra época."
    },
    {
     "id": 5,
     "titulo": "Difícil",
     "desc": "Compras que casi nadie tiene presentes, con montos de su época."
    }
   ],
   "pases": [
    {
     "id": "andres-dalessandro-de-real-zaragoza",
     "jugador": "Andrés D'Alessandro",
     "nivel": 1,
     "otro": {
      "club": "Real Zaragoza",
      "src": "escudos-pf/Espa%C3%B1a/Zaragoza.webp"
     },
     "monto": "€3.500.000",
     "anio": "2007/08"
    },
    {
     "id": "ezequiel-lavezzi-de-genoa",
     "jugador": "Ezequiel Lavezzi",
     "nivel": 1,
     "otro": {
      "club": "Genoa",
      "src": "escudos-pf/Italia/GENOA.webp"
     },
     "monto": "€1.200.000",
     "anio": "2005/06"
    },
    {
     "id": "alejandro-papu-gomez-de-arsenal",
     "jugador": "Alejandro «Papu» Gómez",
     "nivel": 1,
     "otro": {
      "club": "Arsenal de Sarandí",
      "src": "escudos-pf/Resto%20del%20mundo/ARSENAL%20(S).webp"
     },
     "monto": "€1.550.000",
     "anio": "2008/09"
    },
    {
     "id": "cristian-kily-gonzalez-de-rosario-central",
     "jugador": "Cristian «Kily» González",
     "nivel": 1,
     "otro": {
      "club": "Rosario Central",
      "src": "escudos-pf/Argentina/ROSARIO%20CENTRAL.webp"
     },
     "monto": "€200.000",
     "anio": "2009/10"
    },
    {
     "id": "nestor-ortigoza-de-argentinos-juniors",
     "jugador": "Néstor Ortigoza",
     "nivel": 1,
     "otro": {
      "club": "Argentinos Juniors",
      "src": "escudos-pf/Argentina/Argentinos%20Jrs.webp"
     },
     "monto": "€1.820.000",
     "anio": "2010/11"
    },
    {
     "id": "gonzalo-bergessio-de-benfica",
     "jugador": "Gonzalo Bergessio",
     "nivel": 1,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€1.800.000",
     "anio": "2007/08"
    },
    {
     "id": "ezequiel-pocho-cerutti-de-estudiantes-lp",
     "jugador": "Ezequiel «Pocho» Cerutti",
     "nivel": 1,
     "otro": {
      "club": "Estudiantes LP",
      "src": "escudos-pf/Argentina/ESTUDIANTES%20(LP).webp"
     },
     "monto": "€3.200.000",
     "anio": "2015/16"
    },
    {
     "id": "nicolas-blandi-de-boca-juniors",
     "jugador": "Nicolás Blandi",
     "nivel": 1,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€3.200.000",
     "anio": "2013/14"
    },
    {
     "id": "pablo-barrientos-de-catania",
     "jugador": "Pablo Barrientos",
     "nivel": 1,
     "otro": {
      "club": "Catania",
      "src": "escudos-pf/Italia/CATANIA.webp"
     },
     "monto": "€3.000.000",
     "anio": "2014/15"
    },
    {
     "id": "sebastian-loco-abreu-de-defensor-sporting",
     "jugador": "Sebastián «Loco» Abreu",
     "nivel": 1,
     "otro": {
      "club": "Defensor Sporting",
      "src": "escudos-pf/Uruguay/DEFENSOR%20SPORTING.webp"
     },
     "monto": "€750.000",
     "anio": "1996/97"
    },
    {
     "id": "julio-buffarini-de-ferro",
     "jugador": "Julio Buffarini",
     "nivel": 2,
     "otro": {
      "club": "Ferro",
      "src": "escudos-pf/Argentina/FERRO.webp"
     },
     "monto": "€267.000",
     "anio": "2011/12"
    },
    {
     "id": "emanuel-mas-de-san-martin-de-san-juan",
     "jugador": "Emanuel Mas",
     "nivel": 2,
     "otro": {
      "club": "San Martín de San Juan",
      "src": "escudos-pf/Argentina/SAN%20MART%C3%8DN%20(SJ).webp"
     },
     "monto": "€1.150.000",
     "anio": "2013/14"
    },
    {
     "id": "martin-cauteruccio-de-quilmes",
     "jugador": "Martín Cauteruccio",
     "nivel": 2,
     "otro": {
      "club": "Quilmes",
      "src": "escudos-pf/Argentina/QUILMES.webp"
     },
     "monto": "€1.400.000",
     "anio": "2013/14"
    },
    {
     "id": "sebastian-blanco-de-west-brom",
     "jugador": "Sebastián Blanco",
     "nivel": 2,
     "otro": {
      "club": "West Bromwich",
      "src": "escudos-pf/Inglaterra/WEST%20BROMWICH.webp"
     },
     "monto": "€2.000.000",
     "anio": "2015/16"
    },
    {
     "id": "adam-bareiro-de-monterrey",
     "jugador": "Adam Bareiro",
     "nivel": 2,
     "otro": {
      "club": "Monterrey",
      "src": "escudos-pf/M%C3%A9xico/MONTERREY.webp"
     },
     "monto": "€1.900.000",
     "anio": "2022/23"
    },
    {
     "id": "juan-ramirez-de-talleres",
     "jugador": "Juan Ramírez",
     "nivel": 2,
     "otro": {
      "club": "Talleres",
      "src": "escudos-pf/Argentina/TALLERES%20(C).webp"
     },
     "monto": "€2.000.000",
     "anio": "2019/20"
    },
    {
     "id": "gino-peruzzi-de-boca-juniors",
     "jugador": "Gino Peruzzi",
     "nivel": 2,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€700.000",
     "anio": "2018/19"
    },
    {
     "id": "pablo-migliore-de-boca-juniors",
     "jugador": "Pablo Migliore",
     "nivel": 2,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€820.000",
     "anio": "2010/11"
    },
    {
     "id": "piris-da-motta-de-rubio-nu",
     "jugador": "Piris da Motta",
     "nivel": 2,
     "otro": {
      "club": "Rubio Ñu",
      "src": "escudos-pf/Paraguay/RUBIO%20%C3%91U.webp"
     },
     "monto": "€750.000",
     "anio": "2016/17"
    },
    {
     "id": "jonathan-bottinelli-de-sampdoria",
     "jugador": "Jonathan Bottinelli",
     "nivel": 2,
     "otro": {
      "club": "Sampdoria",
      "src": "escudos-pf/Italia/SAMPDORIA.webp"
     },
     "monto": "€1.130.000",
     "anio": "2009/10"
    },
    {
     "id": "ruben-botta-de-pachuca",
     "jugador": "Rubén Botta",
     "nivel": 3,
     "otro": {
      "club": "Pachuca",
      "src": "escudos-pf/M%C3%A9xico/PACHUCA.webp"
     },
     "monto": "€1.700.000",
     "anio": "2016/17"
    },
    {
     "id": "mathias-corujo-de-universidad-de-chile",
     "jugador": "Mathías Corujo",
     "nivel": 3,
     "otro": {
      "club": "Universidad de Chile",
      "src": "escudos-pf/Chile/Universidad%20DE%20CHILE.webp"
     },
     "monto": "€1.600.000",
     "anio": "2016/17"
    },
    {
     "id": "juan-carlos-menseguez-de-wolfsburgo",
     "jugador": "Juan Carlos Menseguez",
     "nivel": 3,
     "otro": {
      "club": "Wolfsburgo",
      "src": "escudos-pf/Alemania/WOLFSBURGO.webp"
     },
     "monto": "€1.100.000",
     "anio": "2007/08"
    },
    {
     "id": "bernardo-romeo-de-osasuna",
     "jugador": "Bernardo Romeo",
     "nivel": 3,
     "otro": {
      "club": "Osasuna",
      "src": "escudos-pf/Espa%C3%B1a/OSASUNA.webp"
     },
     "monto": "€600.000",
     "anio": "2007/08"
    },
    {
     "id": "gaston-fernandez-de-river-plate",
     "jugador": "Gastón Fernández",
     "nivel": 3,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€900.000",
     "anio": "2006/07"
    },
    {
     "id": "hector-fertoli-de-newells",
     "jugador": "Héctor Fértoli",
     "nivel": 3,
     "otro": {
      "club": "Newell's",
      "src": "escudos-pf/Argentina/NEWELL%C2%B4S.webp"
     },
     "monto": "€2.000.000",
     "anio": "2018/19"
    },
    {
     "id": "nicolas-fernandez-de-defensa-y-justicia",
     "jugador": "Nicolás Fernández",
     "nivel": 3,
     "otro": {
      "club": "Defensa y Justicia",
      "src": "escudos-pf/Argentina/DEFENSA%20Y%20JUSTICIA.webp"
     },
     "monto": "€1.700.000",
     "anio": "2019/20"
    },
    {
     "id": "paulo-diaz-de-colo-colo",
     "jugador": "Paulo Díaz",
     "nivel": 3,
     "otro": {
      "club": "Colo-Colo",
      "src": "escudos-pf/Chile/COLO%20COLO.webp"
     },
     "monto": "€920.000",
     "anio": "2015/16"
    },
    {
     "id": "enzo-kalinski-de-quilmes",
     "jugador": "Enzo Kalinski",
     "nivel": 3,
     "otro": {
      "club": "Quilmes",
      "src": "escudos-pf/Argentina/QUILMES.webp"
     },
     "monto": "€600.000",
     "anio": "2011/12"
    },
    {
     "id": "franco-jara-de-benfica",
     "jugador": "Franco Jara",
     "nivel": 3,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "0,375 M € (PRÉSTAMO)",
     "anio": "2012/13"
    },
    {
     "id": "pablo-velazquez-de-libertad",
     "jugador": "Pablo Velázquez",
     "nivel": 4,
     "otro": {
      "club": "Libertad",
      "src": "escudos-pf/Paraguay/LIBERTAD.webp"
     },
     "monto": "€2.250.000",
     "anio": "2010/11"
    },
    {
     "id": "lucas-menossi-de-tigre",
     "jugador": "Lucas Menossi",
     "nivel": 4,
     "otro": {
      "club": "Tigre",
      "src": "escudos-pf/Argentina/TIGRE.webp"
     },
     "monto": "€2.400.000",
     "anio": "2019/20"
    },
    {
     "id": "matias-reali-de-independiente-rivadavia",
     "jugador": "Matías Reali",
     "nivel": 4,
     "otro": {
      "club": "Independiente Rivadavia",
      "src": "escudos-pf/Argentina/INDEPENDIENTE%20RIVADAVIA.webp"
     },
     "monto": "€1.680.000",
     "anio": "2024/25"
    },
    {
     "id": "victor-salazar-de-rosario-central",
     "jugador": "Víctor Salazar",
     "nivel": 4,
     "otro": {
      "club": "Rosario Central",
      "src": "escudos-pf/Argentina/ROSARIO%20CENTRAL.webp"
     },
     "monto": "€1.650.000",
     "anio": "2017/18"
    },
    {
     "id": "gabriel-gudino-de-atletico-de-rafaela",
     "jugador": "Gabriel Gudiño",
     "nivel": 4,
     "otro": {
      "club": "Atlético de Rafaela",
      "src": "escudos-pf/Argentina/ATL%C3%89TICO%20RAFAELA.webp"
     },
     "monto": "€1.480.000",
     "anio": "2017/18"
    },
    {
     "id": "juan-camilo-salazar-de-millonarios",
     "jugador": "Juan Camilo Salazar",
     "nivel": 4,
     "otro": {
      "club": "Millonarios",
      "src": "escudos-pf/Colombia/MILLONARIOS.webp"
     },
     "monto": "€1.200.000",
     "anio": "2018/19"
    },
    {
     "id": "juan-salgueiro-de-estudiantes-lp",
     "jugador": "Juan Salgueiro",
     "nivel": 4,
     "otro": {
      "club": "Estudiantes LP",
      "src": "escudos-pf/Argentina/ESTUDIANTES%20(LP).webp"
     },
     "monto": "€1.120.000",
     "anio": "2010/11"
    },
    {
     "id": "mauro-pitton-de-union",
     "jugador": "Mauro Pittón",
     "nivel": 4,
     "otro": {
      "club": "Unión",
      "src": "escudos-pf/Argentina/UNI%C3%93N.webp"
     },
     "monto": "€1.100.000",
     "anio": "2019/20"
    },
    {
     "id": "facundo-bruera-de-olimpia",
     "jugador": "Facundo Bruera",
     "nivel": 4,
     "otro": {
      "club": "Olimpia",
      "src": "escudos-pf/Paraguay/OLIMPIA.webp"
     },
     "monto": "€1.100.000",
     "anio": "2024/25"
    },
    {
     "id": "alexis-cuello-de-almagro",
     "jugador": "Alexis Cuello",
     "nivel": 4,
     "otro": {
      "club": "Almagro",
      "src": "escudos-pf/Argentina/ALMAGRO.webp"
     },
     "monto": "€1.000.000",
     "anio": "2024/25"
    },
    {
     "id": "alexis-castro-de-tigre",
     "jugador": "Alexis Castro",
     "nivel": 5,
     "otro": {
      "club": "Tigre",
      "src": "escudos-pf/Argentina/TIGRE.webp"
     },
     "monto": "€1.500.000",
     "anio": "2017/18"
    },
    {
     "id": "bruno-pitton-de-union",
     "jugador": "Bruno Pittón",
     "nivel": 5,
     "otro": {
      "club": "Unión",
      "src": "escudos-pf/Argentina/UNI%C3%93N.webp"
     },
     "monto": "€1.100.000",
     "anio": "2019/20"
    },
    {
     "id": "facundo-altamirano-de-banfield",
     "jugador": "Facundo Altamirano",
     "nivel": 5,
     "otro": {
      "club": "Banfield",
      "src": "escudos-pf/Argentina/BANFIELD.webp"
     },
     "monto": "€1.100.000",
     "anio": "2023/24"
    },
    {
     "id": "yeison-gordillo-de-deportes-tolima",
     "jugador": "Yeison Gordillo",
     "nivel": 5,
     "otro": {
      "club": "Deportes Tolima",
      "src": "escudos-pf/Colombia/DEPORTES%20TOLIMA.webp"
     },
     "monto": "€1.000.000",
     "anio": "2020/21"
    },
    {
     "id": "franco-mussis-de-copenhague",
     "jugador": "Franco Mussis",
     "nivel": 5,
     "otro": {
      "club": "Copenhague",
      "src": "escudos-pf/Resto%20del%20mundo/COPENHAGUE.webp"
     },
     "monto": "€1.000.000",
     "anio": "2014/15"
    },
    {
     "id": "gaston-aguirre-de-newells",
     "jugador": "Gastón Aguirre",
     "nivel": 5,
     "otro": {
      "club": "Newell's",
      "src": "escudos-pf/Argentina/NEWELL%C2%B4S.webp"
     },
     "monto": "€850.000",
     "anio": "2007/08"
    },
    {
     "id": "silvio-gonzalez-de-lanus",
     "jugador": "Silvio González",
     "nivel": 5,
     "otro": {
      "club": "Lanús",
      "src": "escudos-pf/Argentina/LAN%C3%9AS.webp"
     },
     "monto": "€650.000",
     "anio": "2003/04"
    },
    {
     "id": "martin-rolle-de-olimpo",
     "jugador": "Martín Rolle",
     "nivel": 5,
     "otro": {
      "club": "Olimpo",
      "src": "escudos-pf/Resto%20del%20mundo/OLIMPO.webp"
     },
     "monto": "€600.000",
     "anio": "2012/13"
    },
    {
     "id": "rene-pontoni-de-newells",
     "jugador": "René Pontoni",
     "nivel": 5,
     "otro": {
      "club": "Newell's",
      "src": "escudos-pf/Argentina/NEWELL%C2%B4S.webp"
     },
     "monto": "100.000 PESOS",
     "anio": "1945"
    },
    {
     "id": "rafael-albrecht-de-estudiantes-lp",
     "jugador": "Rafael Albrecht",
     "nivel": 5,
     "otro": {
      "club": "Estudiantes LP",
      "src": "escudos-pf/Argentina/ESTUDIANTES%20(LP).webp"
     },
     "monto": "10 MILLONES DE PESOS M/N",
     "anio": "1962"
    }
   ]
  }
 },
 "el-rojo": {
  "club": {
   "club": "Independiente",
   "src": "escudos-pf/Argentina/INDEPENDIENTE.webp"
  },
  "ventas": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Fácil",
     "desc": "Los pases que todos recuerdan."
    },
    {
     "id": 2,
     "titulo": "Media-fácil",
     "desc": "Ídolos y ventas grandes de los últimos años."
    },
    {
     "id": 3,
     "titulo": "Media",
     "desc": "Hay que haberlos visto irse."
    },
    {
     "id": 4,
     "titulo": "Media-difícil",
     "desc": "Ventas que pasaron más desapercibidas."
    },
    {
     "id": 5,
     "titulo": "Difícil",
     "desc": "Salieron del club, y pocos se acuerdan a dónde."
    }
   ],
   "pases": [
    {
     "id": "sergio-aguero-atletico-de-madrid",
     "jugador": "Sergio Agüero",
     "nivel": 1,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€23.000.000",
     "anio": "2006/07"
    },
    {
     "id": "diego-forlan-manchester-united",
     "jugador": "Diego Forlán",
     "nivel": 1,
     "otro": {
      "club": "Manchester United",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20UNITED.webp"
     },
     "monto": "€11.000.000",
     "anio": "2001/02"
    },
    {
     "id": "esequiel-barco-atlanta-united",
     "jugador": "Esequiel Barco",
     "nivel": 1,
     "otro": {
      "club": "Atlanta United",
      "src": "escudos-pf/MLS/ATLANTA%20UNITED.webp"
     },
     "monto": "€12.280.000",
     "anio": "2017/18"
    },
    {
     "id": "maximiliano-meza-monterrey",
     "jugador": "Maximiliano Meza",
     "nivel": 1,
     "otro": {
      "club": "Monterrey",
      "src": "escudos-pf/M%C3%A9xico/MONTERREY.webp"
     },
     "monto": "€13.150.000",
     "anio": "2018/19"
    },
    {
     "id": "emiliano-rigoni-zenit",
     "jugador": "Emiliano Rigoni",
     "nivel": 1,
     "otro": {
      "club": "Zenit",
      "src": "escudos-pf/Resto%20del%20mundo/ZENIT.webp"
     },
     "monto": "€9.000.000",
     "anio": "2017/18"
    },
    {
     "id": "nicolas-tagliafico-ajax",
     "jugador": "Nicolás Tagliafico",
     "nivel": 1,
     "otro": {
      "club": "Ajax",
      "src": "escudos-pf/Holanda/AJAX.webp"
     },
     "monto": "€4.000.000",
     "anio": "2017/18"
    },
    {
     "id": "gabriel-milito-real-zaragoza",
     "jugador": "Gabriel Milito",
     "nivel": 1,
     "otro": {
      "club": "Real Zaragoza",
      "src": "escudos-pf/Espa%C3%B1a/Zaragoza.webp"
     },
     "monto": "€3.500.000",
     "anio": "2003/04"
    },
    {
     "id": "lucas-biglia-anderlecht",
     "jugador": "Lucas Biglia",
     "nivel": 1,
     "otro": {
      "club": "Anderlecht",
      "src": "escudos-pf/Resto%20del%20mundo/ANDERLECHT.webp"
     },
     "monto": "€3.000.000",
     "anio": "2006/07"
    },
    {
     "id": "daniel-montenegro-america",
     "jugador": "Daniel Montenegro",
     "nivel": 1,
     "otro": {
      "club": "América",
      "src": "escudos-pf/M%C3%A9xico/AM%C3%89RICA.webp"
     },
     "monto": "€3.600.000",
     "anio": "2009/10"
    },
    {
     "id": "federico-insua-boca-juniors",
     "jugador": "Federico Insúa",
     "nivel": 1,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€2.480.000",
     "anio": "2005/06"
    },
    {
     "id": "german-denis-napoli",
     "jugador": "Germán Denis",
     "nivel": 2,
     "otro": {
      "club": "Napoli",
      "src": "escudos-pf/Italia/NAPOLI.webp"
     },
     "monto": "€7.530.000",
     "anio": "2008/09"
    },
    {
     "id": "matias-vuoso-manchester-city",
     "jugador": "Matías Vuoso",
     "nivel": 2,
     "otro": {
      "club": "Manchester City",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20CITY.webp"
     },
     "monto": "€7.500.000",
     "anio": "2002/03"
    },
    {
     "id": "oscar-ustari-getafe",
     "jugador": "Óscar Ustari",
     "nivel": 2,
     "otro": {
      "club": "Getafe",
      "src": "escudos-pf/Espa%C3%B1a/GETAFE.webp"
     },
     "monto": "€6.000.000",
     "anio": "2007/08"
    },
    {
     "id": "alan-velasco-dallas",
     "jugador": "Alan Velasco",
     "nivel": 2,
     "otro": {
      "club": "Dallas",
      "src": "escudos-pf/MLS/DALLAS.webp"
     },
     "monto": "€6.400.000",
     "anio": "2021/22"
    },
    {
     "id": "emmanuel-gigliotti-toluca",
     "jugador": "Emmanuel Gigliotti",
     "nivel": 2,
     "otro": {
      "club": "Toluca",
      "src": "escudos-pf/M%C3%A9xico/TOLUCA.webp"
     },
     "monto": "€3.000.000",
     "anio": "2018/19"
    },
    {
     "id": "federico-mancuello-flamengo",
     "jugador": "Federico Mancuello",
     "nivel": 2,
     "otro": {
      "club": "Flamengo",
      "src": "escudos-pf/Brasil/FLAMENGO.webp"
     },
     "monto": "€2.760.000",
     "anio": "2015/16"
    },
    {
     "id": "cecilio-dominguez-austin",
     "jugador": "Cecilio Domínguez",
     "nivel": 2,
     "otro": {
      "club": "Austin",
      "src": "escudos-pf/MLS/AUSTIN%20FC.webp"
     },
     "monto": "€2.270.000",
     "anio": "2020/21"
    },
    {
     "id": "nicolas-figal-inter-miami",
     "jugador": "Nicolás Figal",
     "nivel": 2,
     "otro": {
      "club": "Inter Miami",
      "src": "escudos-pf/MLS/INTER%20MIAMI.webp"
     },
     "monto": "€2.220.000",
     "anio": "2019/20"
    },
    {
     "id": "alan-franco-atlanta-united",
     "jugador": "Alan Franco",
     "nivel": 2,
     "otro": {
      "club": "Atlanta United",
      "src": "escudos-pf/MLS/ATLANTA%20UNITED.webp"
     },
     "monto": "€2.550.000",
     "anio": "2020/21"
    },
    {
     "id": "kevin-lomonaco-elche",
     "jugador": "Kevin Lomónaco",
     "nivel": 3,
     "otro": {
      "club": "Elche",
      "src": "escudos-pf/Espa%C3%B1a/ELCHE.webp"
     },
     "monto": "€4.750.000",
     "anio": "2026/27"
    },
    {
     "id": "felipe-loyola-pisa",
     "jugador": "Felipe Loyola",
     "nivel": 3,
     "otro": {
      "club": "Pisa",
      "src": "escudos-pf/Italia/PISA.webp"
     },
     "monto": "€5.500.000",
     "anio": "2026/27"
    },
    {
     "id": "maximiliano-gutierrez-dinamo-moscu",
     "jugador": "Maximiliano Gutiérrez",
     "nivel": 3,
     "otro": {
      "club": "Dinamo Moscú",
      "src": null
     },
     "monto": "€7.000.000",
     "anio": "2026/27"
    },
    {
     "id": "nicolas-frutos-anderlecht",
     "jugador": "Nicolás Frutos",
     "nivel": 3,
     "otro": {
      "club": "Anderlecht",
      "src": "escudos-pf/Resto%20del%20mundo/ANDERLECHT.webp"
     },
     "monto": "€2.500.000",
     "anio": "2005/06"
    },
    {
     "id": "victor-cuesta-internacional",
     "jugador": "Víctor Cuesta",
     "nivel": 3,
     "otro": {
      "club": "Internacional",
      "src": "escudos-pf/Brasil/INTERNACIONAL.webp"
     },
     "monto": "€2.000.000",
     "anio": "2016/17"
    },
    {
     "id": "fabricio-bustos-internacional",
     "jugador": "Fabricio Bustos",
     "nivel": 3,
     "otro": {
      "club": "Internacional",
      "src": "escudos-pf/Brasil/INTERNACIONAL.webp"
     },
     "monto": "€1.250.000",
     "anio": "2021/22"
    },
    {
     "id": "alexander-barboza-libertad",
     "jugador": "Alexander Barboza",
     "nivel": 3,
     "otro": {
      "club": "Libertad",
      "src": "escudos-pf/Paraguay/LIBERTAD.webp"
     },
     "monto": "€1.400.000",
     "anio": "2020/21"
    },
    {
     "id": "braian-romero-defensa-y-justicia",
     "jugador": "Braian Romero",
     "nivel": 3,
     "otro": {
      "club": "Defensa y Justicia",
      "src": "escudos-pf/Argentina/DEFENSA%20Y%20JUSTICIA.webp"
     },
     "monto": "€1.270.000",
     "anio": "2021/22"
    },
    {
     "id": "gabriel-avalos-olimpia",
     "jugador": "Gabriel Ávalos",
     "nivel": 3,
     "otro": {
      "club": "Olimpia",
      "src": "escudos-pf/Paraguay/OLIMPIA.webp"
     },
     "monto": "€810.000",
     "anio": "2026/27"
    },
    {
     "id": "ismael-sosa-gaziantepspor",
     "jugador": "Ismael Sosa",
     "nivel": 4,
     "otro": {
      "club": "Gaziantepspor",
      "src": "escudos-pf/Resto%20del%20mundo/GAZIANTEPSPOR.webp"
     },
     "monto": "€3.500.000",
     "anio": "2010/11"
    },
    {
     "id": "adrian-calello-dinamo-zagreb",
     "jugador": "Adrián Calello",
     "nivel": 4,
     "otro": {
      "club": "Dinamo Zagreb",
      "src": null
     },
     "monto": "€2.200.000",
     "anio": "2008/09"
    },
    {
     "id": "santiago-hidalgo-toulouse",
     "jugador": "Santiago Hidalgo",
     "nivel": 4,
     "otro": {
      "club": "Toulouse",
      "src": "escudos-pf/Francia/TOULOUSE.webp"
     },
     "monto": "€2.500.000",
     "anio": "2025/26"
    },
    {
     "id": "ayrton-costa-royal-amberes",
     "jugador": "Ayrton Costa",
     "nivel": 4,
     "otro": {
      "club": "Royal Amberes",
      "src": "escudos-pf/Resto%20del%20mundo/ROYAL%20AMBERES.webp"
     },
     "monto": "€2.300.000",
     "anio": "2024/25"
    },
    {
     "id": "pato-rodriguez-santos",
     "jugador": "Pato Rodríguez",
     "nivel": 4,
     "otro": {
      "club": "Santos",
      "src": "escudos-pf/Brasil/SANTOS.webp"
     },
     "monto": "€1.600.000",
     "anio": "2012/13"
    },
    {
     "id": "matias-pisano-cruzeiro",
     "jugador": "Matías Pisano",
     "nivel": 4,
     "otro": {
      "club": "Cruzeiro",
      "src": "escudos-pf/Brasil/CRUZEIRO.webp"
     },
     "monto": "€830.000",
     "anio": "2015/16"
    },
    {
     "id": "juan-martin-lucero-johor-dt",
     "jugador": "Juan Martín Lucero",
     "nivel": 4,
     "otro": {
      "club": "Johor DT",
      "src": null
     },
     "monto": "€1.300.000",
     "anio": "2015/16"
    },
    {
     "id": "david-abraham-basilea",
     "jugador": "David Abraham",
     "nivel": 4,
     "otro": {
      "club": "Basilea",
      "src": "escudos-pf/Resto%20del%20mundo/BASILEA.webp"
     },
     "monto": "€2.700.000",
     "anio": "2008/09"
    },
    {
     "id": "carlos-matheu-cagliari",
     "jugador": "Carlos Matheu",
     "nivel": 4,
     "otro": {
      "club": "Cagliari",
      "src": "escudos-pf/Italia/CAGLIARI.webp"
     },
     "monto": "€2.060.000",
     "anio": "2008/09"
    },
    {
     "id": "cristian-diaz-udinese",
     "jugador": "Cristian Díaz",
     "nivel": 5,
     "otro": {
      "club": "Udinese",
      "src": "escudos-pf/Italia/UDINESE.webp"
     },
     "monto": "€2.000.000",
     "anio": "2000/01"
    },
    {
     "id": "raimundo-orsi-juventus",
     "jugador": "Raimundo Orsi",
     "nivel": 5,
     "otro": {
      "club": "Juventus",
      "src": "escudos-pf/Italia/JUVENTUS.webp"
     },
     "monto": "50 €",
     "anio": "1928"
    },
    {
     "id": "gustavo-lopez-real-zaragoza",
     "jugador": "Gustavo López",
     "nivel": 5,
     "otro": {
      "club": "Real Zaragoza",
      "src": "escudos-pf/Espa%C3%B1a/Zaragoza.webp"
     },
     "monto": "€2.520.000",
     "anio": "1995/96"
    },
    {
     "id": "sebastian-rambert-inter",
     "jugador": "Sebastián Rambert",
     "nivel": 5,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€2.100.000",
     "anio": "1995/96"
    },
    {
     "id": "diego-cagna-boca-juniors",
     "jugador": "Diego Cagna",
     "nivel": 5,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€1.250.000",
     "anio": "1996/97"
    },
    {
     "id": "jose-luis-calderon-napoli",
     "jugador": "José Luis Calderón",
     "nivel": 5,
     "otro": {
      "club": "Napoli",
      "src": "escudos-pf/Italia/NAPOLI.webp"
     },
     "monto": "€3.870.000",
     "anio": "1997/98"
    },
    {
     "id": "daniel-bertoni-sevilla",
     "jugador": "Daniel Bertoni",
     "nivel": 5,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "70 MILLONES DE PESETAS",
     "anio": "1978"
    },
    {
     "id": "gabriel-calderon-betis",
     "jugador": "Gabriel Calderón",
     "nivel": 5,
     "otro": {
      "club": "Betis",
      "src": "escudos-pf/Espa%C3%B1a/REAL%20BETIS.webp"
     },
     "monto": "30 MILLONES DE PESETAS",
     "anio": "1983"
    }
   ]
  },
  "compras": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Fácil",
     "desc": "Las llegadas que todos recuerdan."
    },
    {
     "id": 2,
     "titulo": "Media-fácil",
     "desc": "Refuerzos grandes de los últimos años."
    },
    {
     "id": 3,
     "titulo": "Media",
     "desc": "Hay que acordarse de dónde vinieron."
    },
    {
     "id": 4,
     "titulo": "Media-difícil",
     "desc": "Llegadas que pasaron más desapercibidas, y algunas de otra época."
    },
    {
     "id": 5,
     "titulo": "Difícil",
     "desc": "Compras que casi nadie tiene presentes, con montos de su época."
    }
   ],
   "pases": [
    {
     "id": "daniel-montenegro-de-saturn-ramenskoe",
     "jugador": "Daniel Montenegro",
     "nivel": 1,
     "otro": {
      "club": "Saturn Ramenskoe",
      "src": null
     },
     "monto": "€3.500.000",
     "anio": "2006/07"
    },
    {
     "id": "cecilio-dominguez-de-america",
     "jugador": "Cecilio Domínguez",
     "nivel": 1,
     "otro": {
      "club": "América",
      "src": "escudos-pf/M%C3%A9xico/AM%C3%89RICA.webp"
     },
     "monto": "€5.300.000",
     "anio": "2018/19"
    },
    {
     "id": "silvio-romero-de-america",
     "jugador": "Silvio Romero",
     "nivel": 1,
     "otro": {
      "club": "América",
      "src": "escudos-pf/M%C3%A9xico/AM%C3%89RICA.webp"
     },
     "monto": "€3.400.000",
     "anio": "2017/18"
    },
    {
     "id": "alexander-barboza-de-river-plate",
     "jugador": "Alexander Barboza",
     "nivel": 1,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€3.300.000",
     "anio": "2019/20"
    },
    {
     "id": "nicolas-tagliafico-de-banfield",
     "jugador": "Nicolás Tagliafico",
     "nivel": 1,
     "otro": {
      "club": "Banfield",
      "src": "escudos-pf/Argentina/BANFIELD.webp"
     },
     "monto": "€2.780.000",
     "anio": "2014/15"
    },
    {
     "id": "maximiliano-meza-de-gimnasia",
     "jugador": "Maximiliano Meza",
     "nivel": 1,
     "otro": {
      "club": "Gimnasia",
      "src": "escudos-pf/Argentina/GIMNASIA%20(LP).webp"
     },
     "monto": "€2.700.000",
     "anio": "2016/17"
    },
    {
     "id": "emmanuel-gigliotti-de-chongqing-dangdai-lifan",
     "jugador": "Emmanuel Gigliotti",
     "nivel": 1,
     "otro": {
      "club": "Chongqing Lifan",
      "src": null
     },
     "monto": "€1.240.000",
     "anio": "2016/17"
    },
    {
     "id": "pablo-perez-de-boca-juniors",
     "jugador": "Pablo Pérez",
     "nivel": 1,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€900.000",
     "anio": "2019/20"
    },
    {
     "id": "gabriel-milito-de-barcelona",
     "jugador": "Gabriel Milito",
     "nivel": 1,
     "otro": {
      "club": "Barcelona",
      "src": "escudos-pf/Espa%C3%B1a/BARCELONA.webp"
     },
     "monto": "LIBRE",
     "anio": "2011/12"
    },
    {
     "id": "cristian-rodriguez-de-atletico-de-madrid",
     "jugador": "Cristian Rodríguez",
     "nivel": 1,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "LIBRE",
     "anio": "2015/16"
    },
    {
     "id": "felipe-loyola-de-huachipato",
     "jugador": "Felipe Loyola",
     "nivel": 2,
     "otro": {
      "club": "Huachipato",
      "src": "escudos-pf/Chile/HUACHIPATO.webp"
     },
     "monto": "€4.890.000",
     "anio": "2024/25"
    },
    {
     "id": "emiliano-rigoni-de-belgrano",
     "jugador": "Emiliano Rigoni",
     "nivel": 2,
     "otro": {
      "club": "Belgrano",
      "src": "escudos-pf/Argentina/BELGRANO%20(C).webp"
     },
     "monto": "€1.550.000",
     "anio": "2015/16"
    },
    {
     "id": "leandro-fernandez-de-godoy-cruz",
     "jugador": "Leandro Fernández",
     "nivel": 2,
     "otro": {
      "club": "Godoy Cruz",
      "src": "escudos-pf/Argentina/GODOY%20CRUZ.webp"
     },
     "monto": "€1.550.000",
     "anio": "2015/16"
    },
    {
     "id": "diego-vera-de-estudiantes-lp",
     "jugador": "Diego Vera",
     "nivel": 2,
     "otro": {
      "club": "Estudiantes LP",
      "src": "escudos-pf/Argentina/ESTUDIANTES%20(LP).webp"
     },
     "monto": "€1.350.000",
     "anio": "2015/16"
    },
    {
     "id": "juan-sanchez-mino-de-torino",
     "jugador": "Juan Sánchez Miño",
     "nivel": 2,
     "otro": {
      "club": "Torino",
      "src": "escudos-pf/Italia/TORINO.webp"
     },
     "monto": "€1.280.000",
     "anio": "2016/17"
    },
    {
     "id": "ivan-marcone-de-elche",
     "jugador": "Iván Marcone",
     "nivel": 2,
     "otro": {
      "club": "Elche",
      "src": "escudos-pf/Espa%C3%B1a/ELCHE.webp"
     },
     "monto": "€1.900.000",
     "anio": "2022/23"
    },
    {
     "id": "lucas-albertengo-de-atletico-de-rafaela",
     "jugador": "Lucas Albertengo",
     "nivel": 2,
     "otro": {
      "club": "Atlético de Rafaela",
      "src": "escudos-pf/Argentina/ATL%C3%89TICO%20RAFAELA.webp"
     },
     "monto": "€2.000.000",
     "anio": "2014/15"
    },
    {
     "id": "federico-insua-de-argentinos-juniors",
     "jugador": "Federico Insúa",
     "nivel": 2,
     "otro": {
      "club": "Argentinos Juniors",
      "src": "escudos-pf/Argentina/Argentinos%20Jrs.webp"
     },
     "monto": "€3.000.000",
     "anio": "2002/03"
    },
    {
     "id": "santiago-montiel-de-argentinos-juniors",
     "jugador": "Santiago Montiel",
     "nivel": 2,
     "otro": {
      "club": "Argentinos Juniors",
      "src": "escudos-pf/Argentina/Argentinos%20Jrs.webp"
     },
     "monto": "€1.350.000",
     "anio": "2024/25"
    },
    {
     "id": "fernando-gaibor-de-emelec",
     "jugador": "Fernando Gaibor",
     "nivel": 2,
     "otro": {
      "club": "Emelec",
      "src": "escudos-pf/Ecuador/EMELEC.webp"
     },
     "monto": "€3.250.000",
     "anio": "2017/18"
    },
    {
     "id": "walter-mazzantti-de-huracan",
     "jugador": "Walter Mazzantti",
     "nivel": 3,
     "otro": {
      "club": "Huracán",
      "src": "escudos-pf/Argentina/HURAC%C3%81N.webp"
     },
     "monto": "€3.000.000",
     "anio": "2025/26"
    },
    {
     "id": "kevin-lomonaco-de-rb-bragantino",
     "jugador": "Kevin Lomónaco",
     "nivel": 3,
     "otro": {
      "club": "RB Bragantino",
      "src": "escudos-pf/Brasil/BRAGANTINO.webp"
     },
     "monto": "€2.900.000",
     "anio": "2025/26"
    },
    {
     "id": "braian-romero-de-argentinos-juniors",
     "jugador": "Braian Romero",
     "nivel": 3,
     "otro": {
      "club": "Argentinos Juniors",
      "src": "escudos-pf/Argentina/Argentinos%20Jrs.webp"
     },
     "monto": "€2.000.000",
     "anio": "2017/18"
    },
    {
     "id": "sebastian-palacios-de-pachuca",
     "jugador": "Sebastián Palacios",
     "nivel": 3,
     "otro": {
      "club": "Pachuca",
      "src": "escudos-pf/M%C3%A9xico/PACHUCA.webp"
     },
     "monto": "€2.000.000",
     "anio": "2019/20"
    },
    {
     "id": "luciano-cabral-de-leon",
     "jugador": "Luciano Cabral",
     "nivel": 3,
     "otro": {
      "club": "León",
      "src": "escudos-pf/M%C3%A9xico/CLUB%20LE%C3%93N.webp"
     },
     "monto": "€2.150.000",
     "anio": "2024/25"
    },
    {
     "id": "carlos-matheu-de-cagliari",
     "jugador": "Carlos Matheu",
     "nivel": 3,
     "otro": {
      "club": "Cagliari",
      "src": "escudos-pf/Italia/CAGLIARI.webp"
     },
     "monto": "€1.050.000",
     "anio": "2009/10"
    },
    {
     "id": "victor-cuesta-de-arsenal",
     "jugador": "Víctor Cuesta",
     "nivel": 3,
     "otro": {
      "club": "Arsenal de Sarandí",
      "src": "escudos-pf/Resto%20del%20mundo/ARSENAL%20(S).webp"
     },
     "monto": "€1.000.000",
     "anio": "2014/15"
    },
    {
     "id": "alexis-canelo-de-tijuana",
     "jugador": "Alexis Canelo",
     "nivel": 3,
     "otro": {
      "club": "Tijuana",
      "src": "escudos-pf/M%C3%A9xico/TIJUANA.webp"
     },
     "monto": "€910.000",
     "anio": "2023/24"
    },
    {
     "id": "pablo-hernandez-de-celta",
     "jugador": "Pablo Hernández",
     "nivel": 3,
     "otro": {
      "club": "Celta",
      "src": "escudos-pf/Espa%C3%B1a/CELTA%20DE%20VIGO.webp"
     },
     "monto": "€1.300.000",
     "anio": "2018/19"
    },
    {
     "id": "martin-campana-de-defensor-sporting",
     "jugador": "Martín Campaña",
     "nivel": 3,
     "otro": {
      "club": "Defensor Sporting",
      "src": "escudos-pf/Uruguay/DEFENSOR%20SPORTING.webp"
     },
     "monto": "€600.000",
     "anio": "2016/17"
    },
    {
     "id": "matias-abaldo-de-defensor-sporting",
     "jugador": "Matías Abaldo",
     "nivel": 4,
     "otro": {
      "club": "Defensor Sporting",
      "src": "escudos-pf/Uruguay/DEFENSOR%20SPORTING.webp"
     },
     "monto": "€2.700.000",
     "anio": "2026/27"
    },
    {
     "id": "gabriel-avalos-de-argentinos-juniors",
     "jugador": "Gabriel Ávalos",
     "nivel": 4,
     "otro": {
      "club": "Argentinos Juniors",
      "src": "escudos-pf/Argentina/Argentinos%20Jrs.webp"
     },
     "monto": "€1.820.000",
     "anio": "2023/24"
    },
    {
     "id": "maximiliano-gutierrez-de-huachipato",
     "jugador": "Maximiliano Gutiérrez",
     "nivel": 4,
     "otro": {
      "club": "Huachipato",
      "src": "escudos-pf/Chile/HUACHIPATO.webp"
     },
     "monto": "€1.700.000",
     "anio": "2026/27"
    },
    {
     "id": "leonardo-godoy-de-athletico-paranaense",
     "jugador": "Leonardo Godoy",
     "nivel": 4,
     "otro": {
      "club": "Athletico Paranaense",
      "src": "escudos-pf/Brasil/ATHLETICO%20PARANAENSE.webp"
     },
     "monto": "€1.650.000",
     "anio": "2025/26"
    },
    {
     "id": "santiago-toloza-de-arsenal",
     "jugador": "Santiago Toloza",
     "nivel": 4,
     "otro": {
      "club": "Arsenal de Sarandí",
      "src": "escudos-pf/Resto%20del%20mundo/ARSENAL%20(S).webp"
     },
     "monto": "€1.110.000",
     "anio": "2023/24"
    },
    {
     "id": "gaston-silva-de-torino",
     "jugador": "Gastón Silva",
     "nivel": 4,
     "otro": {
      "club": "Torino",
      "src": "escudos-pf/Italia/TORINO.webp"
     },
     "monto": "€1.400.000",
     "anio": "2017/18"
    },
    {
     "id": "lucas-romero-de-cruzeiro",
     "jugador": "Lucas Romero",
     "nivel": 4,
     "otro": {
      "club": "Cruzeiro",
      "src": "escudos-pf/Brasil/CRUZEIRO.webp"
     },
     "monto": "€4.000.000",
     "anio": "2019/20"
    },
    {
     "id": "andres-silvera-de-san-lorenzo",
     "jugador": "Andrés Silvera",
     "nivel": 4,
     "otro": {
      "club": "San Lorenzo",
      "src": "escudos-pf/Argentina/SAN%20LORENZO.webp"
     },
     "monto": "€460.000",
     "anio": "2009/10"
    },
    {
     "id": "jhonny-quinonez-de-aucas",
     "jugador": "Jhonny Quiñónez",
     "nivel": 4,
     "otro": {
      "club": "Aucas",
      "src": "escudos-pf/Ecuador/AUCAS.webp"
     },
     "monto": "€910.000",
     "anio": "2023/24"
    },
    {
     "id": "diego-rodriguez-de-godoy-cruz",
     "jugador": "Diego Rodríguez",
     "nivel": 5,
     "otro": {
      "club": "Godoy Cruz",
      "src": "escudos-pf/Argentina/GODOY%20CRUZ.webp"
     },
     "monto": "€1.300.000",
     "anio": "2014/15"
    },
    {
     "id": "jose-luis-calderon-de-napoli",
     "jugador": "José Luis Calderón",
     "nivel": 5,
     "otro": {
      "club": "Napoli",
      "src": "escudos-pf/Italia/NAPOLI.webp"
     },
     "monto": "€1.030.000",
     "anio": "1997/98"
    },
    {
     "id": "matias-pisano-de-chacarita",
     "jugador": "Matías Pisano",
     "nivel": 5,
     "otro": {
      "club": "Chacarita",
      "src": "escudos-pf/Argentina/CHACARITA.webp"
     },
     "monto": "€340.000",
     "anio": "2013/14"
    },
    {
     "id": "nicolas-frutos-de-gimnasia",
     "jugador": "Nicolás Frutos",
     "nivel": 5,
     "otro": {
      "club": "Gimnasia",
      "src": "escudos-pf/Argentina/GIMNASIA%20(LP).webp"
     },
     "monto": "€550.000",
     "anio": "2004/05"
    },
    {
     "id": "leonel-nunez-de-olympiacos",
     "jugador": "Leonel Núñez",
     "nivel": 5,
     "otro": {
      "club": "Olympiacos",
      "src": "escudos-pf/Resto%20del%20mundo/OLYMPIACOS.webp"
     },
     "monto": "€1.880.000",
     "anio": "2008/09"
    },
    {
     "id": "jonathan-menendez-de-talleres",
     "jugador": "Jonathan Menéndez",
     "nivel": 5,
     "otro": {
      "club": "Talleres",
      "src": "escudos-pf/Argentina/TALLERES%20(C).webp"
     },
     "monto": "€2.400.000",
     "anio": "2017/18"
    },
    {
     "id": "lucas-pusineri-de-san-lorenzo",
     "jugador": "Lucas Pusineri",
     "nivel": 5,
     "otro": {
      "club": "San Lorenzo",
      "src": "escudos-pf/Argentina/SAN%20LORENZO.webp"
     },
     "monto": "€400.000",
     "anio": "2002/03"
    },
    {
     "id": "arsenio-erico-de-nacional-paraguay",
     "jugador": "Arsenio Erico",
     "nivel": 5,
     "otro": {
      "club": "Nacional (Paraguay)",
      "src": "escudos-pf/Paraguay/NACIONAL%20(P).webp"
     },
     "monto": "12 MIL PESOS",
     "anio": "1934"
    },
    {
     "id": "vicente-de-la-mata-de-central-cordoba-r",
     "jugador": "Vicente de la Mata",
     "nivel": 5,
     "otro": {
      "club": "Central Córdoba (R)",
      "src": "escudos-pf/Argentina/CENTRAL%20C%C3%93RDOBA%20(R).webp"
     },
     "monto": "27.500 PESOS",
     "anio": "1937"
    },
    {
     "id": "carlos-cecconato-de-el-porvenir",
     "jugador": "Carlos Cecconato",
     "nivel": 5,
     "otro": {
      "club": "El Porvenir",
      "src": "escudos-pf/Argentina/EL%20PORVENIR.webp"
     },
     "monto": "4.000 PESOS MÁS DOS PASES",
     "anio": "1947"
    }
   ]
  }
 },
 "el-canalla": {
  "club": {
   "club": "Rosario Central",
   "src": "escudos-pf/Argentina/ROSARIO%20CENTRAL.webp"
  },
  "ventas": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Fácil",
     "desc": "Los pases que todos recuerdan."
    },
    {
     "id": 2,
     "titulo": "Media-fácil",
     "desc": "Ídolos y ventas grandes de los últimos años."
    },
    {
     "id": 3,
     "titulo": "Media",
     "desc": "Hay que haberlos visto irse."
    },
    {
     "id": 4,
     "titulo": "Media-difícil",
     "desc": "Ventas que pasaron más desapercibidas."
    },
    {
     "id": 5,
     "titulo": "Difícil",
     "desc": "Salieron del club, y pocos se acuerdan a dónde."
    }
   ],
   "pases": [
    {
     "id": "alejo-veliz-tottenham",
     "jugador": "Alejo Véliz",
     "nivel": 1,
     "otro": {
      "club": "Tottenham",
      "src": "escudos-pf/Inglaterra/TOTTENHAM.webp"
     },
     "monto": "€15.000.000",
     "anio": "2023/24"
    },
    {
     "id": "giovani-lo-celso-psg",
     "jugador": "Giovani Lo Celso",
     "nivel": 1,
     "otro": {
      "club": "PSG",
      "src": "escudos-pf/Francia/PSG.webp"
     },
     "monto": "€10.000.000",
     "anio": "2016/17"
    },
    {
     "id": "angel-di-maria-benfica",
     "jugador": "Ángel Di María",
     "nivel": 1,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€8.000.000",
     "anio": "2007/08"
    },
    {
     "id": "facundo-buonanotte-brighton",
     "jugador": "Facundo Buonanotte",
     "nivel": 1,
     "otro": {
      "club": "Brighton",
      "src": "escudos-pf/Inglaterra/BRIGHTON%20ALBION.webp"
     },
     "monto": "€6.000.000",
     "anio": "2022/23"
    },
    {
     "id": "franco-cervi-benfica",
     "jugador": "Franco Cervi",
     "nivel": 1,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€5.700.000",
     "anio": "2016/17"
    },
    {
     "id": "marco-ruben-river-plate",
     "jugador": "Marco Ruben",
     "nivel": 1,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€3.800.000",
     "anio": "2006/07"
    },
    {
     "id": "gino-infantino-fiorentina",
     "jugador": "Gino Infantino",
     "nivel": 1,
     "otro": {
      "club": "Fiorentina",
      "src": "escudos-pf/Italia/FIORENTINA.webp"
     },
     "monto": "€3.000.000",
     "anio": "2023/24"
    },
    {
     "id": "marcelo-larrondo-river-plate",
     "jugador": "Marcelo Larrondo",
     "nivel": 1,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€3.000.000",
     "anio": "2016/17"
    },
    {
     "id": "lautaro-blanco-elche",
     "jugador": "Lautaro Blanco",
     "nivel": 1,
     "otro": {
      "club": "Elche",
      "src": "escudos-pf/Espa%C3%B1a/ELCHE.webp"
     },
     "monto": "€1.960.000",
     "anio": "2022/23"
    },
    {
     "id": "javier-pinola-river-plate",
     "jugador": "Javier Pinola",
     "nivel": 1,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€1.350.000",
     "anio": "2017/18"
    },
    {
     "id": "walter-montoya-sevilla",
     "jugador": "Walter Montoya",
     "nivel": 2,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€5.500.000",
     "anio": "2016/17"
    },
    {
     "id": "federico-carrizo-boca-juniors",
     "jugador": "Federico Carrizo",
     "nivel": 2,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€2.400.000",
     "anio": "2014/15"
    },
    {
     "id": "mauricio-martinez-racing-club",
     "jugador": "Mauricio Martínez",
     "nivel": 2,
     "otro": {
      "club": "Racing Club",
      "src": "escudos-pf/Argentina/RACING%20CLUB.webp"
     },
     "monto": "€2.200.000",
     "anio": "2018/19"
    },
    {
     "id": "conan-ledesma-cadiz",
     "jugador": "Conan Ledesma",
     "nivel": 2,
     "otro": {
      "club": "Cádiz",
      "src": "escudos-pf/Espa%C3%B1a/CADIZ.webp"
     },
     "monto": "€1.800.000",
     "anio": "2021/22"
    },
    {
     "id": "alejandro-donatti-flamengo",
     "jugador": "Alejandro Donatti",
     "nivel": 2,
     "otro": {
      "club": "Flamengo",
      "src": "escudos-pf/Brasil/FLAMENGO.webp"
     },
     "monto": "€1.750.000",
     "anio": "2016/17"
    },
    {
     "id": "fernando-zampedri-universidad-catolica",
     "jugador": "Fernando Zampedri",
     "nivel": 2,
     "otro": {
      "club": "Universidad Católica",
      "src": "escudos-pf/Chile/Universidad%20CAT%C3%93LICA.webp"
     },
     "monto": "€1.590.000",
     "anio": "2020/21"
    },
    {
     "id": "guillermo-burdisso-boca-juniors",
     "jugador": "Guillermo Burdisso",
     "nivel": 2,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€1.500.000",
     "anio": "2012/13"
    },
    {
     "id": "rodrigo-villagra-talleres",
     "jugador": "Rodrigo Villagra",
     "nivel": 2,
     "otro": {
      "club": "Talleres",
      "src": "escudos-pf/Argentina/TALLERES%20(C).webp"
     },
     "monto": "€1.100.000",
     "anio": "2021/22"
    },
    {
     "id": "mario-kempes-valencia",
     "jugador": "Mario Kempes",
     "nivel": 2,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€580.000",
     "anio": "1976/77"
    },
    {
     "id": "kily-gonzalez-san-lorenzo",
     "jugador": "Kily González",
     "nivel": 2,
     "otro": {
      "club": "San Lorenzo",
      "src": "escudos-pf/Argentina/SAN%20LORENZO.webp"
     },
     "monto": "€200.000",
     "anio": "2009/10"
    },
    {
     "id": "ezequiel-gonzalez-fiorentina",
     "jugador": "Ezequiel González",
     "nivel": 3,
     "otro": {
      "club": "Fiorentina",
      "src": "escudos-pf/Italia/FIORENTINA.webp"
     },
     "monto": "€5.340.000",
     "anio": "2001/02"
    },
    {
     "id": "maximiliano-lovera-olympiacos",
     "jugador": "Maximiliano Lovera",
     "nivel": 3,
     "otro": {
      "club": "Olympiacos",
      "src": "escudos-pf/Resto%20del%20mundo/OLYMPIACOS.webp"
     },
     "monto": "€3.300.000",
     "anio": "2019/20"
    },
    {
     "id": "tomas-costa-porto",
     "jugador": "Tomás Costa",
     "nivel": 3,
     "otro": {
      "club": "Porto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€3.200.000",
     "anio": "2008/09"
    },
    {
     "id": "damian-musto-tijuana",
     "jugador": "Damián Musto",
     "nivel": 3,
     "otro": {
      "club": "Tijuana",
      "src": "escudos-pf/M%C3%A9xico/TIJUANA.webp"
     },
     "monto": "€1.750.000",
     "anio": "2017/18"
    },
    {
     "id": "victor-salazar-san-lorenzo",
     "jugador": "Víctor Salazar",
     "nivel": 3,
     "otro": {
      "club": "San Lorenzo",
      "src": "escudos-pf/Argentina/SAN%20LORENZO.webp"
     },
     "monto": "€1.650.000",
     "anio": "2017/18"
    },
    {
     "id": "leonardo-gil-al-ittihad",
     "jugador": "Leonardo Gil",
     "nivel": 3,
     "otro": {
      "club": "Al-Ittihad",
      "src": null
     },
     "monto": "€1.600.000",
     "anio": "2019/20"
    },
    {
     "id": "cesar-delgado-cruz-azul",
     "jugador": "César Delgado",
     "nivel": 3,
     "otro": {
      "club": "Cruz Azul",
      "src": "escudos-pf/M%C3%A9xico/CRUZ%20AZUL.webp"
     },
     "monto": "€1.500.000",
     "anio": "2003/04"
    },
    {
     "id": "paulo-ferrari-river-plate",
     "jugador": "Paulo Ferrari",
     "nivel": 3,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€1.500.000",
     "anio": "2005/06"
    },
    {
     "id": "cristian-villagra-river-plate",
     "jugador": "Cristian Villagra",
     "nivel": 3,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€500.000",
     "anio": "2006/07"
    },
    {
     "id": "matias-caruzzo-argentinos-juniors",
     "jugador": "Matías Caruzzo",
     "nivel": 3,
     "otro": {
      "club": "Argentinos Juniors",
      "src": "escudos-pf/Argentina/Argentinos%20Jrs.webp"
     },
     "monto": "€180.000",
     "anio": "2019/20"
    },
    {
     "id": "walter-gaitan-villarreal",
     "jugador": "Walter Gaitán",
     "nivel": 4,
     "otro": {
      "club": "Villarreal",
      "src": "escudos-pf/Espa%C3%B1a/VILLAREAL.webp"
     },
     "monto": "€4.500.000",
     "anio": "1998/99"
    },
    {
     "id": "luciano-figueroa-birmingham",
     "jugador": "Luciano Figueroa",
     "nivel": 4,
     "otro": {
      "club": "Birmingham",
      "src": "escudos-pf/Inglaterra/BIRMINGHAM.webp"
     },
     "monto": "€3.750.000",
     "anio": "2003/04"
    },
    {
     "id": "jesus-mendez-boca-juniors",
     "jugador": "Jesús Méndez",
     "nivel": 4,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€1.540.000",
     "anio": "2009/10"
    },
    {
     "id": "gonzalo-castillejos-lanus",
     "jugador": "Gonzalo Castillejos",
     "nivel": 4,
     "otro": {
      "club": "Lanús",
      "src": "escudos-pf/Argentina/LAN%C3%9AS.webp"
     },
     "monto": "€1.400.000",
     "anio": "2009/10"
    },
    {
     "id": "joaquin-pereyra-atletico-tucuman",
     "jugador": "Joaquín Pereyra",
     "nivel": 4,
     "otro": {
      "club": "Atlético Tucumán",
      "src": "escudos-pf/Argentina/ATL%C3%89TICO%20TUCUM%C3%81N.webp"
     },
     "monto": "€938.000",
     "anio": "2022/23"
    },
    {
     "id": "lautaro-giaccone-argentinos-juniors",
     "jugador": "Lautaro Giaccone",
     "nivel": 4,
     "otro": {
      "club": "Argentinos Juniors",
      "src": "escudos-pf/Argentina/Argentinos%20Jrs.webp"
     },
     "monto": "€850.000",
     "anio": "2025/26"
    },
    {
     "id": "cata-diaz-cruz-azul",
     "jugador": "Cata Díaz",
     "nivel": 4,
     "otro": {
      "club": "Cruz Azul",
      "src": "escudos-pf/M%C3%A9xico/CRUZ%20AZUL.webp"
     },
     "monto": "€850.000",
     "anio": "2003/04"
    },
    {
     "id": "cristian-alvarez-espanyol",
     "jugador": "Cristian Álvarez",
     "nivel": 4,
     "otro": {
      "club": "Espanyol",
      "src": "escudos-pf/Espa%C3%B1a/ESPANYOL.webp"
     },
     "monto": "€600.000",
     "anio": "2008/09"
    },
    {
     "id": "ignacio-russo-tigre",
     "jugador": "Ignacio Russo",
     "nivel": 4,
     "otro": {
      "club": "Tigre",
      "src": "escudos-pf/Argentina/TIGRE.webp"
     },
     "monto": "€595.000",
     "anio": "2025/26"
    },
    {
     "id": "paulo-wanchope-fc-tokyo",
     "jugador": "Paulo Wanchope",
     "nivel": 4,
     "otro": {
      "club": "FC Tokyo",
      "src": null
     },
     "monto": "€500.000",
     "anio": "2006/07"
    },
    {
     "id": "pablo-vitti-banfield",
     "jugador": "Pablo Vitti",
     "nivel": 5,
     "otro": {
      "club": "Banfield",
      "src": "escudos-pf/Argentina/BANFIELD.webp"
     },
     "monto": "€3.500.000",
     "anio": "2006/07"
    },
    {
     "id": "horacio-carbonari-derby-county",
     "jugador": "Horacio Carbonari",
     "nivel": 5,
     "otro": {
      "club": "Derby County",
      "src": "escudos-pf/Inglaterra/DERBY%20COUNTY.webp"
     },
     "monto": "€3.000.000",
     "anio": "1998/99"
    },
    {
     "id": "santiago-garcia-palermo",
     "jugador": "Santiago García",
     "nivel": 5,
     "otro": {
      "club": "Palermo",
      "src": "escudos-pf/Italia/PALERMO.webp"
     },
     "monto": "€1.600.000",
     "anio": "2010/11"
    },
    {
     "id": "duvan-vergara-america-de-cali",
     "jugador": "Duván Vergara",
     "nivel": 5,
     "otro": {
      "club": "América de Cali",
      "src": "escudos-pf/Colombia/AM%C3%89RICA%20DE%20CALI.webp"
     },
     "monto": "€1.250.000",
     "anio": "2019/20"
    },
    {
     "id": "cristian-colusso-sevilla",
     "jugador": "Cristian Colusso",
     "nivel": 5,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€1.200.000",
     "anio": "1996/97"
    },
    {
     "id": "ronald-raldes-al-hilal",
     "jugador": "Ronald Raldes",
     "nivel": 5,
     "otro": {
      "club": "Al-Hilal",
      "src": "escudos-pf/Resto%20del%20mundo/AL%20HILAL.webp"
     },
     "monto": "€1.100.000",
     "anio": "2008/09"
    },
    {
     "id": "gabriel-loeschbor-racing-club",
     "jugador": "Gabriel Loeschbor",
     "nivel": 5,
     "otro": {
      "club": "Racing Club",
      "src": "escudos-pf/Argentina/RACING%20CLUB.webp"
     },
     "monto": "€1.100.000",
     "anio": "2000/01"
    },
    {
     "id": "nery-dominguez-queretaro",
     "jugador": "Nery Domínguez",
     "nivel": 5,
     "otro": {
      "club": "Querétaro",
      "src": "escudos-pf/M%C3%A9xico/QUER%C3%89TARO.webp"
     },
     "monto": "€1.000.000",
     "anio": "2015/16"
    },
    {
     "id": "mario-paglialunga-catania",
     "jugador": "Mario Paglialunga",
     "nivel": 5,
     "otro": {
      "club": "Catania",
      "src": "escudos-pf/Italia/CATANIA.webp"
     },
     "monto": "€840.000",
     "anio": "2011/12"
    },
    {
     "id": "facundo-almada-mazatlan",
     "jugador": "Facundo Almada",
     "nivel": 5,
     "otro": {
      "club": "Mazatlán",
      "src": "escudos-pf/M%C3%A9xico/MAZATL%C3%81N.webp"
     },
     "monto": "€500.000",
     "anio": "2023/24"
    }
   ]
  },
  "compras": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Fácil",
     "desc": "Las llegadas que todos recuerdan."
    },
    {
     "id": 2,
     "titulo": "Media",
     "desc": "Hay que acordarse de dónde vinieron."
    },
    {
     "id": 3,
     "titulo": "Difícil",
     "desc": "Compras que casi nadie tiene presentes."
    }
   ],
   "pases": [
    {
     "id": "enzo-copetti-de-charlotte",
     "jugador": "Enzo Copetti",
     "nivel": 1,
     "otro": {
      "club": "Charlotte",
      "src": "escudos-pf/MLS/CHARLOTTE%20FC.webp"
     },
     "monto": "€3.950.000",
     "anio": "2023/24"
    },
    {
     "id": "marco-ruben-de-dinamo-de-kiev",
     "jugador": "Marco Ruben",
     "nivel": 1,
     "otro": {
      "club": "Dinamo de Kiev",
      "src": null
     },
     "monto": "€2.900.000",
     "anio": "2015/16"
    },
    {
     "id": "fernando-zampedri-de-atletico-tucuman",
     "jugador": "Fernando Zampedri",
     "nivel": 1,
     "otro": {
      "club": "Atlético Tucumán",
      "src": "escudos-pf/Argentina/ATL%C3%89TICO%20TUCUM%C3%81N.webp"
     },
     "monto": "€2.200.000",
     "anio": "2017/18"
    },
    {
     "id": "vicente-pizarro-de-colo-colo",
     "jugador": "Vicente Pizarro",
     "nivel": 1,
     "otro": {
      "club": "Colo-Colo",
      "src": "escudos-pf/Chile/COLO%20COLO.webp"
     },
     "monto": "€1.900.000",
     "anio": "2025/26"
    },
    {
     "id": "jaminton-campaz-de-gremio",
     "jugador": "Jáminton Campaz",
     "nivel": 1,
     "otro": {
      "club": "Grêmio",
      "src": "escudos-pf/Brasil/GREMIO.webp"
     },
     "monto": "€1.840.000",
     "anio": "2023/24"
    },
    {
     "id": "juan-cruz-komar-de-talleres",
     "jugador": "Juan Cruz Komar",
     "nivel": 1,
     "otro": {
      "club": "Talleres",
      "src": "escudos-pf/Argentina/TALLERES%20(C).webp"
     },
     "monto": "€1.590.000",
     "anio": "2021/22"
    },
    {
     "id": "agustin-sandez-de-boca-juniors",
     "jugador": "Agustín Sández",
     "nivel": 1,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€917.000",
     "anio": "2023/24"
    },
    {
     "id": "federico-carrizo-de-boca-juniors",
     "jugador": "Federico Carrizo",
     "nivel": 1,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€800.000",
     "anio": "2016/17"
    },
    {
     "id": "maximiliano-lovera-de-olympiacos",
     "jugador": "Maximiliano Lovera",
     "nivel": 1,
     "otro": {
      "club": "Olympiacos",
      "src": "escudos-pf/Resto%20del%20mundo/OLYMPIACOS.webp"
     },
     "monto": "€800.000",
     "anio": "2024/25"
    },
    {
     "id": "marcelo-larrondo-de-torino",
     "jugador": "Marcelo Larrondo",
     "nivel": 1,
     "otro": {
      "club": "Torino",
      "src": "escudos-pf/Italia/TORINO.webp"
     },
     "monto": "€500.000",
     "anio": "2015/16"
    },
    {
     "id": "mauricio-martinez-de-union",
     "jugador": "Mauricio Martínez",
     "nivel": 2,
     "otro": {
      "club": "Unión",
      "src": "escudos-pf/Argentina/UNI%C3%93N.webp"
     },
     "monto": "€1.750.000",
     "anio": "2016/17"
    },
    {
     "id": "lucas-gamba-de-huracan",
     "jugador": "Lucas Gamba",
     "nivel": 2,
     "otro": {
      "club": "Huracán",
      "src": "escudos-pf/Argentina/HURAC%C3%81N.webp"
     },
     "monto": "€1.300.000",
     "anio": "2019/20"
    },
    {
     "id": "marco-torsiglieri-de-morelia",
     "jugador": "Marco Torsiglieri",
     "nivel": 2,
     "otro": {
      "club": "Morelia",
      "src": "escudos-pf/M%C3%A9xico/MORELIA.webp"
     },
     "monto": "€1.300.000",
     "anio": "2016/17"
    },
    {
     "id": "fabian-rinaudo-de-gimnasia",
     "jugador": "Fabián Rinaudo",
     "nivel": 2,
     "otro": {
      "club": "Gimnasia",
      "src": "escudos-pf/Argentina/GIMNASIA%20(LP).webp"
     },
     "monto": "€1.140.000",
     "anio": "2018/19"
    },
    {
     "id": "leonardo-gil-de-estudiantes",
     "jugador": "Leonardo Gil",
     "nivel": 2,
     "otro": {
      "club": "Estudiantes",
      "src": "escudos-pf/Argentina/ESTUDIANTES%20(LP).webp"
     },
     "monto": "€950.000",
     "anio": "2017/18"
    },
    {
     "id": "fabian-bordagaray-de-defensa-y-justicia",
     "jugador": "Fabián Bordagaray",
     "nivel": 2,
     "otro": {
      "club": "Defensa y Justicia",
      "src": "escudos-pf/Argentina/DEFENSA%20Y%20JUSTICIA.webp"
     },
     "monto": "€900.000",
     "anio": "2016/17"
    },
    {
     "id": "emanuel-coronel-de-banfield",
     "jugador": "Emanuel Coronel",
     "nivel": 2,
     "otro": {
      "club": "Banfield",
      "src": "escudos-pf/Argentina/BANFIELD.webp"
     },
     "monto": "€835.000",
     "anio": "2023/24"
    },
    {
     "id": "washington-camacho-de-racing-club",
     "jugador": "Washington Camacho",
     "nivel": 2,
     "otro": {
      "club": "Racing Club",
      "src": "escudos-pf/Argentina/RACING%20CLUB.webp"
     },
     "monto": "€810.000",
     "anio": "2017/18"
    },
    {
     "id": "matias-caruzzo-de-san-lorenzo",
     "jugador": "Matías Caruzzo",
     "nivel": 2,
     "otro": {
      "club": "San Lorenzo",
      "src": "escudos-pf/Argentina/SAN%20LORENZO.webp"
     },
     "monto": "€760.000",
     "anio": "2018/19"
    },
    {
     "id": "carlos-luna-de-river-plate",
     "jugador": "Carlos Luna",
     "nivel": 2,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€450.000",
     "anio": "2013/14"
    },
    {
     "id": "jose-luis-fernandez-de-godoy-cruz",
     "jugador": "José Luis Fernández",
     "nivel": 3,
     "otro": {
      "club": "Godoy Cruz",
      "src": "escudos-pf/Argentina/GODOY%20CRUZ.webp"
     },
     "monto": "€1.700.000",
     "anio": "2014/15"
    },
    {
     "id": "jose-leguizamon-de-olimpia",
     "jugador": "José Leguizamón",
     "nivel": 3,
     "otro": {
      "club": "Olimpia",
      "src": "escudos-pf/Paraguay/OLIMPIA.webp"
     },
     "monto": "€1.400.000",
     "anio": "2016/17"
    },
    {
     "id": "diego-zabala-de-union",
     "jugador": "Diego Zabala",
     "nivel": 3,
     "otro": {
      "club": "Unión",
      "src": "escudos-pf/Argentina/UNI%C3%93N.webp"
     },
     "monto": "€1.100.000",
     "anio": "2019/20"
    },
    {
     "id": "tobias-cervera-de-aldosivi",
     "jugador": "Tobías Cervera",
     "nivel": 3,
     "otro": {
      "club": "Aldosivi",
      "src": "escudos-pf/Argentina/ALDOSIVI.webp"
     },
     "monto": "€933.000",
     "anio": "2023/24"
    },
    {
     "id": "diego-rodriguez-de-independiente",
     "jugador": "Diego Rodríguez",
     "nivel": 3,
     "otro": {
      "club": "Independiente",
      "src": "escudos-pf/Argentina/INDEPENDIENTE.webp"
     },
     "monto": "€625.000",
     "anio": "2017/18"
    },
    {
     "id": "jesus-mendez-de-st-gallen",
     "jugador": "Jesús Méndez",
     "nivel": 3,
     "otro": {
      "club": "St. Gallen",
      "src": "escudos-pf/Resto%20del%20mundo/ST.%20GALLEN.webp"
     },
     "monto": "€550.000",
     "anio": "2008/09"
    },
    {
     "id": "paul-ambrosi-de-liga-de-quito",
     "jugador": "Paúl Ambrosi",
     "nivel": 3,
     "otro": {
      "club": "Liga de Quito",
      "src": "escudos-pf/Ecuador/LIGA%20DE%20QUITO.webp"
     },
     "monto": "€490.000",
     "anio": "2009/10"
    },
    {
     "id": "jhonatan-candia-de-huracan",
     "jugador": "Jhonatan Candia",
     "nivel": 3,
     "otro": {
      "club": "Huracán",
      "src": "escudos-pf/Argentina/HURAC%C3%81N.webp"
     },
     "monto": "€480.000",
     "anio": "2022/23"
    },
    {
     "id": "alfonso-parot-de-universidad-catolica",
     "jugador": "Alfonso Parot",
     "nivel": 3,
     "otro": {
      "club": "Universidad Católica",
      "src": "escudos-pf/Chile/Universidad%20CAT%C3%93LICA.webp"
     },
     "monto": "€374.000",
     "anio": "2017/18"
    },
    {
     "id": "facundo-mallo-de-defensor-sporting",
     "jugador": "Facundo Mallo",
     "nivel": 3,
     "otro": {
      "club": "Defensor Sporting",
      "src": "escudos-pf/Uruguay/DEFENSOR%20SPORTING.webp"
     },
     "monto": "€367.000",
     "anio": "2023/24"
    }
   ]
  }
 },
 "el-merengue": {
  "club": {
   "club": "Real Madrid",
   "src": "escudos-pf/Espa%C3%B1a/REAL%20MADRID.webp"
  },
  "ventas": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Muy fácil",
     "desc": "Las ventas que conoce todo el mundo."
    },
    {
     "id": 2,
     "titulo": "Fácil",
     "desc": "Las ventas que todos recuerdan."
    },
    {
     "id": 3,
     "titulo": "Media-fácil",
     "desc": "Figuras y pases grandes de los últimos años."
    },
    {
     "id": 4,
     "titulo": "Media",
     "desc": "Hay que acordarse de dónde vinieron o a dónde se fueron."
    },
    {
     "id": 5,
     "titulo": "Media-difícil",
     "desc": "Pases que pasaron más desapercibidos."
    },
    {
     "id": 6,
     "titulo": "Difícil",
     "desc": "Pocos se acuerdan, y algunos son de otra época."
    },
    {
     "id": 7,
     "titulo": "Muy difícil",
     "desc": "Para los que saben todo del club."
    }
   ],
   "pases": [
    {
     "id": "cristiano-ronaldo-juventus",
     "jugador": "Cristiano Ronaldo",
     "nivel": 1,
     "otro": {
      "club": "Juventus",
      "src": "escudos-pf/Italia/JUVENTUS.webp"
     },
     "monto": "€117.000.000",
     "anio": "2018/19"
    },
    {
     "id": "angel-di-maria-manchester-united",
     "jugador": "Ángel Di María",
     "nivel": 1,
     "otro": {
      "club": "Manchester United",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20UNITED.webp"
     },
     "monto": "€75.000.000",
     "anio": "2014/15"
    },
    {
     "id": "ronaldo-milan",
     "jugador": "Ronaldo",
     "nivel": 1,
     "otro": {
      "club": "Milan",
      "src": "escudos-pf/Italia/MILAN.webp"
     },
     "monto": "€7.500.000",
     "anio": "2006/07"
    },
    {
     "id": "mesut-ozil-arsenal",
     "jugador": "Mesut Özil",
     "nivel": 1,
     "otro": {
      "club": "Arsenal",
      "src": "escudos-pf/Inglaterra/ARSENAL.webp"
     },
     "monto": "€47.000.000",
     "anio": "2013/14"
    },
    {
     "id": "gonzalo-higuain-napoli",
     "jugador": "Gonzalo Higuaín",
     "nivel": 1,
     "otro": {
      "club": "Napoli",
      "src": "escudos-pf/Italia/NAPOLI.webp"
     },
     "monto": "€39.000.000",
     "anio": "2013/14"
    },
    {
     "id": "casemiro-manchester-united",
     "jugador": "Casemiro",
     "nivel": 1,
     "otro": {
      "club": "Manchester United",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20UNITED.webp"
     },
     "monto": "€70.000.000",
     "anio": "2022/23"
    },
    {
     "id": "arjen-robben-bayern-munich",
     "jugador": "Arjen Robben",
     "nivel": 1,
     "otro": {
      "club": "Bayern Múnich",
      "src": "escudos-pf/Alemania/BAYERN%20M%C3%9CNICH.webp"
     },
     "monto": "€25.000.000",
     "anio": "2009/10"
    },
    {
     "id": "wesley-sneijder-inter",
     "jugador": "Wesley Sneijder",
     "nivel": 1,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€15.000.000",
     "anio": "2009/10"
    },
    {
     "id": "raphael-varane-manchester-united",
     "jugador": "Raphaël Varane",
     "nivel": 1,
     "otro": {
      "club": "Manchester United",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20UNITED.webp"
     },
     "monto": "€40.000.000",
     "anio": "2021/22"
    },
    {
     "id": "alvaro-morata-chelsea",
     "jugador": "Álvaro Morata",
     "nivel": 1,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€66.000.000",
     "anio": "2017/18"
    },
    {
     "id": "mateo-kovacic-chelsea",
     "jugador": "Mateo Kovačić",
     "nivel": 2,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€45.000.000",
     "anio": "2019/20"
    },
    {
     "id": "achraf-hakimi-inter",
     "jugador": "Achraf Hakimi",
     "nivel": 2,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€43.000.000",
     "anio": "2020/21"
    },
    {
     "id": "claude-makelele-chelsea",
     "jugador": "Claude Makélélé",
     "nivel": 2,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€20.000.000",
     "anio": "2003/04"
    },
    {
     "id": "fernando-redondo-milan",
     "jugador": "Fernando Redondo",
     "nivel": 2,
     "otro": {
      "club": "Milan",
      "src": "escudos-pf/Italia/MILAN.webp"
     },
     "monto": "€17.500.000",
     "anio": "2000/01"
    },
    {
     "id": "xabi-alonso-bayern-munich",
     "jugador": "Xabi Alonso",
     "nivel": 2,
     "otro": {
      "club": "Bayern Múnich",
      "src": "escudos-pf/Alemania/BAYERN%20M%C3%9CNICH.webp"
     },
     "monto": "€9.000.000",
     "anio": "2014/15"
    },
    {
     "id": "robinho-manchester-city",
     "jugador": "Robinho",
     "nivel": 2,
     "otro": {
      "club": "Manchester City",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20CITY.webp"
     },
     "monto": "€43.000.000",
     "anio": "2008/09"
    },
    {
     "id": "samuel-etoo-mallorca",
     "jugador": "Samuel Eto'o",
     "nivel": 2,
     "otro": {
      "club": "Mallorca",
      "src": "escudos-pf/Espa%C3%B1a/MALLORCA.webp"
     },
     "monto": "€7.200.000",
     "anio": "1999/00"
    },
    {
     "id": "martin-degaard-arsenal",
     "jugador": "Martin Ødegaard",
     "nivel": 2,
     "otro": {
      "club": "Arsenal",
      "src": "escudos-pf/Inglaterra/ARSENAL.webp"
     },
     "monto": "€35.000.000",
     "anio": "2021/22"
    },
    {
     "id": "keylor-navas-psg",
     "jugador": "Keylor Navas",
     "nivel": 2,
     "otro": {
      "club": "PSG",
      "src": "escudos-pf/Francia/PSG.webp"
     },
     "monto": "€15.000.000",
     "anio": "2019/20"
    },
    {
     "id": "theo-hernandez-milan",
     "jugador": "Theo Hernández",
     "nivel": 2,
     "otro": {
      "club": "Milan",
      "src": "escudos-pf/Italia/MILAN.webp"
     },
     "monto": "€22.800.000",
     "anio": "2019/20"
    },
    {
     "id": "nico-paz-como",
     "jugador": "Nico Paz",
     "nivel": 3,
     "otro": {
      "club": "Como",
      "src": "escudos-pf/Italia/COMO%201907.webp"
     },
     "monto": "€66.000.000",
     "anio": "2024/25"
    },
    {
     "id": "michael-owen-newcastle",
     "jugador": "Michael Owen",
     "nivel": 3,
     "otro": {
      "club": "Newcastle",
      "src": "escudos-pf/Inglaterra/NEWCASTLE.webp"
     },
     "monto": "€23.500.000",
     "anio": "2005/06"
    },
    {
     "id": "clarence-seedorf-inter",
     "jugador": "Clarence Seedorf",
     "nivel": 3,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€24.000.000",
     "anio": "1999/00"
    },
    {
     "id": "walter-samuel-inter",
     "jugador": "Walter Samuel",
     "nivel": 3,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€16.000.000",
     "anio": "2005/06"
    },
    {
     "id": "nicolas-anelka-psg",
     "jugador": "Nicolas Anelka",
     "nivel": 3,
     "otro": {
      "club": "PSG",
      "src": "escudos-pf/Francia/PSG.webp"
     },
     "monto": "€34.500.000",
     "anio": "2000/01"
    },
    {
     "id": "javier-saviola-benfica",
     "jugador": "Javier Saviola",
     "nivel": 3,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€5.000.000",
     "anio": "2009/10"
    },
    {
     "id": "fernando-gago-valencia",
     "jugador": "Fernando Gago",
     "nivel": 3,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€3.500.000",
     "anio": "2012/13"
    },
    {
     "id": "gabriel-heinze-marsella",
     "jugador": "Gabriel Heinze",
     "nivel": 3,
     "otro": {
      "club": "Marsella",
      "src": "escudos-pf/Francia/OLYMPIQUE%20MARSELLA.webp"
     },
     "monto": "€1.500.000",
     "anio": "2009/10"
    },
    {
     "id": "klaas-jan-huntelaar-milan",
     "jugador": "Klaas-Jan Huntelaar",
     "nivel": 3,
     "otro": {
      "club": "Milan",
      "src": "escudos-pf/Italia/MILAN.webp"
     },
     "monto": "€15.000.000",
     "anio": "2009/10"
    },
    {
     "id": "rafael-van-der-vaart-tottenham",
     "jugador": "Rafael van der Vaart",
     "nivel": 3,
     "otro": {
      "club": "Tottenham",
      "src": "escudos-pf/Inglaterra/TOTTENHAM.webp"
     },
     "monto": "€10.500.000",
     "anio": "2010/11"
    },
    {
     "id": "gheorghe-hagi-brescia",
     "jugador": "Gheorghe Hagi",
     "nivel": 4,
     "otro": {
      "club": "Brescia",
      "src": "escudos-pf/Italia/BRESCIA.webp"
     },
     "monto": "€4.000.000",
     "anio": "1992/93"
    },
    {
     "id": "davor-suker-arsenal",
     "jugador": "Davor Šuker",
     "nivel": 4,
     "otro": {
      "club": "Arsenal",
      "src": "escudos-pf/Inglaterra/ARSENAL.webp"
     },
     "monto": "€5.400.000",
     "anio": "1999/00"
    },
    {
     "id": "predrag-mijatovic-fiorentina",
     "jugador": "Predrag Mijatović",
     "nivel": 4,
     "otro": {
      "club": "Fiorentina",
      "src": "escudos-pf/Italia/FIORENTINA.webp"
     },
     "monto": "€12.000.000",
     "anio": "1999/00"
    },
    {
     "id": "fernando-morientes-liverpool",
     "jugador": "Fernando Morientes",
     "nivel": 4,
     "otro": {
      "club": "Liverpool",
      "src": "escudos-pf/Inglaterra/LIVERPOOL.webp"
     },
     "monto": "€9.250.000",
     "anio": "2004/05"
    },
    {
     "id": "ivan-zamorano-inter",
     "jugador": "Iván Zamorano",
     "nivel": 4,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€2.100.000",
     "anio": "1996/97"
    },
    {
     "id": "danilo-manchester-city",
     "jugador": "Danilo",
     "nivel": 4,
     "otro": {
      "club": "Manchester City",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20CITY.webp"
     },
     "monto": "€30.000.000",
     "anio": "2017/18"
    },
    {
     "id": "sergio-reguilon-tottenham",
     "jugador": "Sergio Reguilón",
     "nivel": 4,
     "otro": {
      "club": "Tottenham",
      "src": "escudos-pf/Inglaterra/TOTTENHAM.webp"
     },
     "monto": "€30.000.000",
     "anio": "2020/21"
    },
    {
     "id": "marcos-llorente-atletico-de-madrid",
     "jugador": "Marcos Llorente",
     "nivel": 4,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€30.000.000",
     "anio": "2019/20"
    },
    {
     "id": "antonio-cassano-sampdoria",
     "jugador": "Antonio Cassano",
     "nivel": 4,
     "otro": {
      "club": "Sampdoria",
      "src": "escudos-pf/Italia/SAMPDORIA.webp"
     },
     "monto": "€5.000.000",
     "anio": "2008/09"
    },
    {
     "id": "lassana-diarra-anzhi",
     "jugador": "Lassana Diarra",
     "nivel": 4,
     "otro": {
      "club": "Anzhi",
      "src": null
     },
     "monto": "€5.000.000",
     "anio": "2012/13"
    },
    {
     "id": "ezequiel-garay-benfica",
     "jugador": "Ezequiel Garay",
     "nivel": 5,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€5.500.000",
     "anio": "2011/12"
    },
    {
     "id": "jose-callejon-napoli",
     "jugador": "José Callejón",
     "nivel": 5,
     "otro": {
      "club": "Napoli",
      "src": "escudos-pf/Italia/NAPOLI.webp"
     },
     "monto": "€9.500.000",
     "anio": "2013/14"
    },
    {
     "id": "santiago-solari-inter",
     "jugador": "Santiago Solari",
     "nivel": 5,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€2.000.000",
     "anio": "2005/06"
    },
    {
     "id": "raul-albiol-napoli",
     "jugador": "Raúl Albiol",
     "nivel": 5,
     "otro": {
      "club": "Napoli",
      "src": "escudos-pf/Italia/NAPOLI.webp"
     },
     "monto": "€12.000.000",
     "anio": "2013/14"
    },
    {
     "id": "takefusa-kubo-real-sociedad",
     "jugador": "Takefusa Kubo",
     "nivel": 5,
     "otro": {
      "club": "Real Sociedad",
      "src": "escudos-pf/Espa%C3%B1a/REAL%20SOCIEDAD.webp"
     },
     "monto": "€6.500.000",
     "anio": "2022/23"
    },
    {
     "id": "jese-psg",
     "jugador": "Jesé",
     "nivel": 5,
     "otro": {
      "club": "PSG",
      "src": "escudos-pf/Francia/PSG.webp"
     },
     "monto": "€25.000.000",
     "anio": "2016/17"
    },
    {
     "id": "gonzalo-garcia-fulham",
     "jugador": "Gonzalo García",
     "nivel": 5,
     "otro": {
      "club": "Fulham",
      "src": "escudos-pf/Inglaterra/FULHAM.webp"
     },
     "monto": "€40.000.000",
     "anio": "2026/27"
    },
    {
     "id": "alvaro-negredo-sevilla",
     "jugador": "Álvaro Negredo",
     "nivel": 5,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€15.000.000",
     "anio": "2009/10"
    },
    {
     "id": "emerson-milan",
     "jugador": "Emerson",
     "nivel": 5,
     "otro": {
      "club": "Milan",
      "src": "escudos-pf/Italia/MILAN.webp"
     },
     "monto": "€5.000.000",
     "anio": "2007/08"
    },
    {
     "id": "christian-panucci-inter",
     "jugador": "Christian Panucci",
     "nivel": 5,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€9.300.000",
     "anio": "1999/00"
    },
    {
     "id": "roberto-soldado-getafe",
     "jugador": "Roberto Soldado",
     "nivel": 6,
     "otro": {
      "club": "Getafe",
      "src": "escudos-pf/Espa%C3%B1a/GETAFE.webp"
     },
     "monto": "€6.000.000",
     "anio": "2008/09"
    },
    {
     "id": "sergio-canales-valencia",
     "jugador": "Sergio Canales",
     "nivel": 6,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€7.500.000",
     "anio": "2012/13"
    },
    {
     "id": "dani-parejo-getafe",
     "jugador": "Dani Parejo",
     "nivel": 6,
     "otro": {
      "club": "Getafe",
      "src": "escudos-pf/Espa%C3%B1a/GETAFE.webp"
     },
     "monto": "€3.000.000",
     "anio": "2009/10"
    },
    {
     "id": "asier-illarramendi-real-sociedad",
     "jugador": "Asier Illarramendi",
     "nivel": 6,
     "otro": {
      "club": "Real Sociedad",
      "src": "escudos-pf/Espa%C3%B1a/REAL%20SOCIEDAD.webp"
     },
     "monto": "€16.000.000",
     "anio": "2015/16"
    },
    {
     "id": "raul-de-tomas-benfica",
     "jugador": "Raúl de Tomás",
     "nivel": 6,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€20.000.000",
     "anio": "2019/20"
    },
    {
     "id": "mariano-diaz-lyon",
     "jugador": "Mariano Díaz",
     "nivel": 6,
     "otro": {
      "club": "Lyon",
      "src": "escudos-pf/Francia/OLYMPIQUE%20LYON.webp"
     },
     "monto": "€8.000.000",
     "anio": "2017/18"
    },
    {
     "id": "cicinho-roma",
     "jugador": "Cicinho",
     "nivel": 6,
     "otro": {
      "club": "Roma",
      "src": "escudos-pf/Italia/ROMA.webp"
     },
     "monto": "€11.000.000",
     "anio": "2007/08"
    },
    {
     "id": "diego-lopez-villarreal",
     "jugador": "Diego López",
     "nivel": 6,
     "otro": {
      "club": "Villarreal",
      "src": "escudos-pf/Espa%C3%B1a/VILLAREAL.webp"
     },
     "monto": "€7.000.000",
     "anio": "2007/08"
    },
    {
     "id": "julio-baptista-roma",
     "jugador": "Júlio Baptista",
     "nivel": 6,
     "otro": {
      "club": "Roma",
      "src": "escudos-pf/Italia/ROMA.webp"
     },
     "monto": "€10.000.000",
     "anio": "2008/09"
    },
    {
     "id": "javi-garcia-benfica",
     "jugador": "Javi García",
     "nivel": 6,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€7.000.000",
     "anio": "2009/10"
    },
    {
     "id": "ze-roberto-bayer-leverkusen",
     "jugador": "Zé Roberto",
     "nivel": 7,
     "otro": {
      "club": "Bayer Leverkusen",
      "src": "escudos-pf/Alemania/BAYER%20LEVERKUSEN.webp"
     },
     "monto": "€7.000.000",
     "anio": "1998/99"
    },
    {
     "id": "geremi-chelsea",
     "jugador": "Geremi",
     "nivel": 7,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€10.000.000",
     "anio": "2003/04"
    },
    {
     "id": "jonathan-woodgate-middlesbrough",
     "jugador": "Jonathan Woodgate",
     "nivel": 7,
     "otro": {
      "club": "Middlesbrough",
      "src": "escudos-pf/Inglaterra/MIDDLESBROUGH.webp"
     },
     "monto": "€9.600.000",
     "anio": "2007/08"
    },
    {
     "id": "nuri-sahin-borussia-dortmund",
     "jugador": "Nuri Şahin",
     "nivel": 7,
     "otro": {
      "club": "Borussia Dortmund",
      "src": "escudos-pf/Alemania/BORUSSIA%20DORTMUND.webp"
     },
     "monto": "€7.000.000",
     "anio": "2014/15"
    },
    {
     "id": "christian-karembeu-middlesbrough",
     "jugador": "Christian Karembeu",
     "nivel": 7,
     "otro": {
      "club": "Middlesbrough",
      "src": "escudos-pf/Inglaterra/MIDDLESBROUGH.webp"
     },
     "monto": "€8.750.000",
     "anio": "2000/01"
    },
    {
     "id": "denis-cheryshev-villarreal",
     "jugador": "Denis Cheryshev",
     "nivel": 7,
     "otro": {
      "club": "Villarreal",
      "src": "escudos-pf/Espa%C3%B1a/VILLAREAL.webp"
     },
     "monto": "€7.000.000",
     "anio": "2016/17"
    },
    {
     "id": "paul-breitner-eintracht-braunschweig",
     "jugador": "Paul Breitner",
     "nivel": 7,
     "otro": {
      "club": "Eintracht Braunschweig",
      "src": "escudos-pf/Alemania/EINTRACHT%20BRAUNSCHWEIG.webp"
     },
     "monto": "€800.000",
     "anio": "1977/78"
    },
    {
     "id": "rafael-martin-vazquez-torino",
     "jugador": "Rafael Martín Vázquez",
     "nivel": 7,
     "otro": {
      "club": "Torino",
      "src": "escudos-pf/Italia/TORINO.webp"
     },
     "monto": "€2.400.000",
     "anio": "1990/91"
    },
    {
     "id": "juan-esnaider-atletico-de-madrid",
     "jugador": "Juan Esnáider",
     "nivel": 7,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€2.400.000",
     "anio": "1996/97"
    },
    {
     "id": "alvaro-arbeloa-deportivo-la-coruna",
     "jugador": "Álvaro Arbeloa",
     "nivel": 7,
     "otro": {
      "club": "Deportivo La Coruña",
      "src": "escudos-pf/Espa%C3%B1a/DEPORTIVO%20LA%20CORU%C3%91A.webp"
     },
     "monto": "€1.300.000",
     "anio": "2006/07"
    }
   ]
  },
  "compras": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Muy fácil",
     "desc": "Las compras que conoce todo el mundo."
    },
    {
     "id": 2,
     "titulo": "Fácil",
     "desc": "Las compras que todos recuerdan."
    },
    {
     "id": 3,
     "titulo": "Media-fácil",
     "desc": "Figuras y pases grandes de los últimos años."
    },
    {
     "id": 4,
     "titulo": "Media",
     "desc": "Hay que acordarse de dónde vinieron o a dónde se fueron."
    },
    {
     "id": 5,
     "titulo": "Media-difícil",
     "desc": "Pases que pasaron más desapercibidos."
    },
    {
     "id": 6,
     "titulo": "Difícil",
     "desc": "Pocos se acuerdan, y algunos son de otra época."
    },
    {
     "id": 7,
     "titulo": "Muy difícil",
     "desc": "Para los que saben todo del club."
    }
   ],
   "pases": [
    {
     "id": "jude-bellingham-de-borussia-dortmund",
     "jugador": "Jude Bellingham",
     "nivel": 1,
     "otro": {
      "club": "Borussia Dortmund",
      "src": "escudos-pf/Alemania/BORUSSIA%20DORTMUND.webp"
     },
     "monto": "€127.000.000",
     "anio": "2023/24"
    },
    {
     "id": "eden-hazard-de-chelsea",
     "jugador": "Eden Hazard",
     "nivel": 1,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€120.800.000",
     "anio": "2019/20"
    },
    {
     "id": "gareth-bale-de-tottenham",
     "jugador": "Gareth Bale",
     "nivel": 1,
     "otro": {
      "club": "Tottenham",
      "src": "escudos-pf/Inglaterra/TOTTENHAM.webp"
     },
     "monto": "€101.000.000",
     "anio": "2013/14"
    },
    {
     "id": "cristiano-ronaldo-de-manchester-united",
     "jugador": "Cristiano Ronaldo",
     "nivel": 1,
     "otro": {
      "club": "Manchester United",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20UNITED.webp"
     },
     "monto": "€94.000.000",
     "anio": "2009/10"
    },
    {
     "id": "zinedine-zidane-de-juventus",
     "jugador": "Zinédine Zidane",
     "nivel": 1,
     "otro": {
      "club": "Juventus",
      "src": "escudos-pf/Italia/JUVENTUS.webp"
     },
     "monto": "€77.500.000",
     "anio": "2001/02"
    },
    {
     "id": "kaka-de-milan",
     "jugador": "Kaká",
     "nivel": 1,
     "otro": {
      "club": "Milan",
      "src": "escudos-pf/Italia/MILAN.webp"
     },
     "monto": "€67.000.000",
     "anio": "2009/10"
    },
    {
     "id": "luis-figo-de-barcelona",
     "jugador": "Luís Figo",
     "nivel": 1,
     "otro": {
      "club": "Barcelona",
      "src": "escudos-pf/Espa%C3%B1a/BARCELONA.webp"
     },
     "monto": "€60.000.000",
     "anio": "2000/01"
    },
    {
     "id": "vinicius-junior-de-flamengo",
     "jugador": "Vinícius Júnior",
     "nivel": 1,
     "otro": {
      "club": "Flamengo",
      "src": "escudos-pf/Brasil/FLAMENGO.webp"
     },
     "monto": "€45.000.000",
     "anio": "2018/19"
    },
    {
     "id": "luka-modric-de-tottenham",
     "jugador": "Luka Modrić",
     "nivel": 1,
     "otro": {
      "club": "Tottenham",
      "src": "escudos-pf/Inglaterra/TOTTENHAM.webp"
     },
     "monto": "€35.000.000",
     "anio": "2012/13"
    },
    {
     "id": "karim-benzema-de-lyon",
     "jugador": "Karim Benzema",
     "nivel": 1,
     "otro": {
      "club": "Lyon",
      "src": "escudos-pf/Francia/OLYMPIQUE%20LYON.webp"
     },
     "monto": "€35.000.000",
     "anio": "2009/10"
    },
    {
     "id": "toni-kroos-de-bayern-munich",
     "jugador": "Toni Kroos",
     "nivel": 2,
     "otro": {
      "club": "Bayern Múnich",
      "src": "escudos-pf/Alemania/BAYERN%20M%C3%9CNICH.webp"
     },
     "monto": "€25.000.000",
     "anio": "2014/15"
    },
    {
     "id": "ronaldo-de-inter",
     "jugador": "Ronaldo",
     "nivel": 2,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€45.000.000",
     "anio": "2002/03"
    },
    {
     "id": "david-beckham-de-manchester-united",
     "jugador": "David Beckham",
     "nivel": 2,
     "otro": {
      "club": "Manchester United",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20UNITED.webp"
     },
     "monto": "€37.500.000",
     "anio": "2003/04"
    },
    {
     "id": "james-rodriguez-de-monaco",
     "jugador": "James Rodríguez",
     "nivel": 2,
     "otro": {
      "club": "Mónaco",
      "src": "escudos-pf/Francia/M%C3%93NACO.webp"
     },
     "monto": "€75.000.000",
     "anio": "2014/15"
    },
    {
     "id": "thibaut-courtois-de-chelsea",
     "jugador": "Thibaut Courtois",
     "nivel": 2,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€35.000.000",
     "anio": "2018/19"
    },
    {
     "id": "franco-mastantuono-de-river-plate",
     "jugador": "Franco Mastantuono",
     "nivel": 2,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€45.000.000",
     "anio": "2025/26"
    },
    {
     "id": "sergio-ramos-de-sevilla",
     "jugador": "Sergio Ramos",
     "nivel": 2,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€27.000.000",
     "anio": "2005/06"
    },
    {
     "id": "aurelien-tchouameni-de-monaco",
     "jugador": "Aurélien Tchouaméni",
     "nivel": 2,
     "otro": {
      "club": "Mónaco",
      "src": "escudos-pf/Francia/M%C3%93NACO.webp"
     },
     "monto": "€80.000.000",
     "anio": "2022/23"
    },
    {
     "id": "rodrygo-de-santos",
     "jugador": "Rodrygo",
     "nivel": 2,
     "otro": {
      "club": "Santos",
      "src": "escudos-pf/Brasil/SANTOS.webp"
     },
     "monto": "€45.000.000",
     "anio": "2019/20"
    },
    {
     "id": "angel-di-maria-de-benfica",
     "jugador": "Ángel Di María",
     "nivel": 2,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€33.000.000",
     "anio": "2010/11"
    },
    {
     "id": "eduardo-camavinga-de-rennes",
     "jugador": "Eduardo Camavinga",
     "nivel": 3,
     "otro": {
      "club": "Rennes",
      "src": "escudos-pf/Francia/RENNES.webp"
     },
     "monto": "€31.000.000",
     "anio": "2021/22"
    },
    {
     "id": "eder-militao-de-oporto",
     "jugador": "Éder Militão",
     "nivel": 3,
     "otro": {
      "club": "Oporto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€50.000.000",
     "anio": "2019/20"
    },
    {
     "id": "endrick-de-palmeiras",
     "jugador": "Endrick",
     "nivel": 3,
     "otro": {
      "club": "Palmeiras",
      "src": "escudos-pf/Brasil/PALMEIRAS.webp"
     },
     "monto": "€47.500.000",
     "anio": "2024/25"
    },
    {
     "id": "arda-guler-de-fenerbahce",
     "jugador": "Arda Güler",
     "nivel": 3,
     "otro": {
      "club": "Fenerbahçe",
      "src": "escudos-pf/Resto%20del%20mundo/FENERBAH%C3%87E.webp"
     },
     "monto": "€30.000.000",
     "anio": "2023/24"
    },
    {
     "id": "trent-alexander-arnold-de-liverpool",
     "jugador": "Trent Alexander-Arnold",
     "nivel": 3,
     "otro": {
      "club": "Liverpool",
      "src": "escudos-pf/Inglaterra/LIVERPOOL.webp"
     },
     "monto": "€10.000.000",
     "anio": "2025/26"
    },
    {
     "id": "dean-huijsen-de-bournemouth",
     "jugador": "Dean Huijsen",
     "nivel": 3,
     "otro": {
      "club": "Bournemouth",
      "src": "escudos-pf/Inglaterra/BOURNEMOUTH.webp"
     },
     "monto": "€62.500.000",
     "anio": "2025/26"
    },
    {
     "id": "xabi-alonso-de-liverpool",
     "jugador": "Xabi Alonso",
     "nivel": 3,
     "otro": {
      "club": "Liverpool",
      "src": "escudos-pf/Inglaterra/LIVERPOOL.webp"
     },
     "monto": "€34.500.000",
     "anio": "2009/10"
    },
    {
     "id": "roberto-carlos-de-inter",
     "jugador": "Roberto Carlos",
     "nivel": 3,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€3.600.000",
     "anio": "1996/97"
    },
    {
     "id": "marcelo-de-fluminense",
     "jugador": "Marcelo",
     "nivel": 3,
     "otro": {
      "club": "Fluminense",
      "src": "escudos-pf/Brasil/FLUMINENSE.webp"
     },
     "monto": "€6.500.000",
     "anio": "2006/07"
    },
    {
     "id": "gonzalo-higuain-de-river-plate",
     "jugador": "Gonzalo Higuaín",
     "nivel": 3,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€12.000.000",
     "anio": "2006/07"
    },
    {
     "id": "fabio-cannavaro-de-juventus",
     "jugador": "Fabio Cannavaro",
     "nivel": 4,
     "otro": {
      "club": "Juventus",
      "src": "escudos-pf/Italia/JUVENTUS.webp"
     },
     "monto": "€7.000.000",
     "anio": "2006/07"
    },
    {
     "id": "ruud-van-nistelrooy-de-manchester-united",
     "jugador": "Ruud van Nistelrooy",
     "nivel": 4,
     "otro": {
      "club": "Manchester United",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20UNITED.webp"
     },
     "monto": "€15.000.000",
     "anio": "2006/07"
    },
    {
     "id": "arjen-robben-de-chelsea",
     "jugador": "Arjen Robben",
     "nivel": 4,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€35.000.000",
     "anio": "2007/08"
    },
    {
     "id": "michael-owen-de-liverpool",
     "jugador": "Michael Owen",
     "nivel": 4,
     "otro": {
      "club": "Liverpool",
      "src": "escudos-pf/Inglaterra/LIVERPOOL.webp"
     },
     "monto": "€12.000.000",
     "anio": "2004/05"
    },
    {
     "id": "fernando-redondo-de-tenerife",
     "jugador": "Fernando Redondo",
     "nivel": 4,
     "otro": {
      "club": "Tenerife",
      "src": "escudos-pf/Espa%C3%B1a/TENERIFE.webp"
     },
     "monto": "€3.500.000",
     "anio": "1994/95"
    },
    {
     "id": "fernando-gago-de-boca-juniors",
     "jugador": "Fernando Gago",
     "nivel": 4,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€20.500.000",
     "anio": "2006/07"
    },
    {
     "id": "dani-carvajal-de-bayer-leverkusen",
     "jugador": "Dani Carvajal",
     "nivel": 4,
     "otro": {
      "club": "Bayer Leverkusen",
      "src": "escudos-pf/Alemania/BAYER%20LEVERKUSEN.webp"
     },
     "monto": "€6.500.000",
     "anio": "2013/14"
    },
    {
     "id": "pepe-de-oporto",
     "jugador": "Pepe",
     "nivel": 4,
     "otro": {
      "club": "Oporto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€30.000.000",
     "anio": "2007/08"
    },
    {
     "id": "raphael-varane-de-lens",
     "jugador": "Raphaël Varane",
     "nivel": 4,
     "otro": {
      "club": "Lens",
      "src": "escudos-pf/Francia/LENS.webp"
     },
     "monto": "€11.000.000",
     "anio": "2011/12"
    },
    {
     "id": "mesut-ozil-de-werder-bremen",
     "jugador": "Mesut Özil",
     "nivel": 4,
     "otro": {
      "club": "Werder Bremen",
      "src": "escudos-pf/Alemania/WERDER%20BREMEN.webp"
     },
     "monto": "€18.000.000",
     "anio": "2010/11"
    },
    {
     "id": "wesley-sneijder-de-ajax",
     "jugador": "Wesley Sneijder",
     "nivel": 5,
     "otro": {
      "club": "Ajax",
      "src": "escudos-pf/Holanda/AJAX.webp"
     },
     "monto": "€27.000.000",
     "anio": "2007/08"
    },
    {
     "id": "sami-khedira-de-stuttgart",
     "jugador": "Sami Khedira",
     "nivel": 5,
     "otro": {
      "club": "Stuttgart",
      "src": "escudos-pf/Alemania/STUTTGART.webp"
     },
     "monto": "€14.000.000",
     "anio": "2010/11"
    },
    {
     "id": "isco-de-malaga",
     "jugador": "Isco",
     "nivel": 5,
     "otro": {
      "club": "Málaga",
      "src": "escudos-pf/Espa%C3%B1a/MALAGA.webp"
     },
     "monto": "€30.000.000",
     "anio": "2013/14"
    },
    {
     "id": "yan-diomande-de-leipzig",
     "jugador": "Yan Diomande",
     "nivel": 5,
     "otro": {
      "club": "Leipzig",
      "src": "escudos-pf/Alemania/RB%20LEIPZIG.webp"
     },
     "monto": "€125.000.000",
     "anio": "2026/27"
    },
    {
     "id": "marc-cucurella-de-chelsea",
     "jugador": "Marc Cucurella",
     "nivel": 5,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€55.000.000",
     "anio": "2026/27"
    },
    {
     "id": "alvaro-carreras-de-benfica",
     "jugador": "Álvaro Carreras",
     "nivel": 5,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€50.000.000",
     "anio": "2025/26"
    },
    {
     "id": "clarence-seedorf-de-sampdoria",
     "jugador": "Clarence Seedorf",
     "nivel": 5,
     "otro": {
      "club": "Sampdoria",
      "src": "escudos-pf/Italia/SAMPDORIA.webp"
     },
     "monto": "€8.600.000",
     "anio": "1996/97"
    },
    {
     "id": "mateo-kovacic-de-inter",
     "jugador": "Mateo Kovačić",
     "nivel": 5,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€38.000.000",
     "anio": "2015/16"
    },
    {
     "id": "predrag-mijatovic-de-valencia",
     "jugador": "Predrag Mijatović",
     "nivel": 5,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€9.000.000",
     "anio": "1996/97"
    },
    {
     "id": "alvaro-morata-de-juventus",
     "jugador": "Álvaro Morata",
     "nivel": 5,
     "otro": {
      "club": "Juventus",
      "src": "escudos-pf/Italia/JUVENTUS.webp"
     },
     "monto": "€30.000.000",
     "anio": "2016/17"
    },
    {
     "id": "gheorghe-hagi-de-steaua-bucarest",
     "jugador": "Gheorghe Hagi",
     "nivel": 6,
     "otro": {
      "club": "Steaua Bucarest",
      "src": null
     },
     "monto": "€4.300.000",
     "anio": "1989/90"
    },
    {
     "id": "oscar-ruggeri-de-logrones",
     "jugador": "Oscar Ruggeri",
     "nivel": 6,
     "otro": {
      "club": "Logroñés",
      "src": "escudos-pf/Espa%C3%B1a/LOGRO%C3%91ES.webp"
     },
     "monto": "€1.620.000",
     "anio": "1989/90"
    },
    {
     "id": "ivan-zamorano-de-sevilla",
     "jugador": "Iván Zamorano",
     "nivel": 6,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€3.500.000",
     "anio": "1992/93"
    },
    {
     "id": "claude-makelele-de-celta",
     "jugador": "Claude Makélélé",
     "nivel": 6,
     "otro": {
      "club": "Celta",
      "src": "escudos-pf/Espa%C3%B1a/CELTA%20DE%20VIGO.webp"
     },
     "monto": "€14.000.000",
     "anio": "2000/01"
    },
    {
     "id": "walter-samuel-de-roma",
     "jugador": "Walter Samuel",
     "nivel": 6,
     "otro": {
      "club": "Roma",
      "src": "escudos-pf/Italia/ROMA.webp"
     },
     "monto": "€25.000.000",
     "anio": "2004/05"
    },
    {
     "id": "robinho-de-santos",
     "jugador": "Robinho",
     "nivel": 6,
     "otro": {
      "club": "Santos",
      "src": "escudos-pf/Brasil/SANTOS.webp"
     },
     "monto": "€24.000.000",
     "anio": "2005/06"
    },
    {
     "id": "danilo-de-oporto",
     "jugador": "Danilo",
     "nivel": 6,
     "otro": {
      "club": "Oporto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€31.500.000",
     "anio": "2015/16"
    },
    {
     "id": "ferland-mendy-de-lyon",
     "jugador": "Ferland Mendy",
     "nivel": 6,
     "otro": {
      "club": "Lyon",
      "src": "escudos-pf/Francia/OLYMPIQUE%20LYON.webp"
     },
     "monto": "€48.000.000",
     "anio": "2019/20"
    },
    {
     "id": "luka-jovic-de-eintracht-francfort",
     "jugador": "Luka Jović",
     "nivel": 6,
     "otro": {
      "club": "Eintracht Fráncfort",
      "src": "escudos-pf/Alemania/EINTRACHT%20FRANKFURT.webp"
     },
     "monto": "€63.000.000",
     "anio": "2019/20"
    },
    {
     "id": "davor-suker-de-sevilla",
     "jugador": "Davor Šuker",
     "nivel": 6,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€3.600.000",
     "anio": "1996/97"
    },
    {
     "id": "nicolas-anelka-de-arsenal",
     "jugador": "Nicolas Anelka",
     "nivel": 7,
     "otro": {
      "club": "Arsenal",
      "src": "escudos-pf/Inglaterra/ARSENAL.webp"
     },
     "monto": "€35.000.000",
     "anio": "1999/00"
    },
    {
     "id": "mahamadou-diarra-de-lyon",
     "jugador": "Mahamadou Diarra",
     "nivel": 7,
     "otro": {
      "club": "Lyon",
      "src": "escudos-pf/Francia/OLYMPIQUE%20LYON.webp"
     },
     "monto": "€26.000.000",
     "anio": "2006/07"
    },
    {
     "id": "lassana-diarra-de-portsmouth",
     "jugador": "Lassana Diarra",
     "nivel": 7,
     "otro": {
      "club": "Portsmouth",
      "src": "escudos-pf/Inglaterra/PORTSMOUTH.webp"
     },
     "monto": "€20.000.000",
     "anio": "2008/09"
    },
    {
     "id": "julio-baptista-de-sevilla",
     "jugador": "Júlio Baptista",
     "nivel": 7,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€20.000.000",
     "anio": "2005/06"
    },
    {
     "id": "michel-salgado-de-celta",
     "jugador": "Míchel Salgado",
     "nivel": 7,
     "otro": {
      "club": "Celta",
      "src": "escudos-pf/Espa%C3%B1a/CELTA%20DE%20VIGO.webp"
     },
     "monto": "€6.000.000",
     "anio": "1999/00"
    },
    {
     "id": "ivan-helguera-de-espanyol",
     "jugador": "Iván Helguera",
     "nivel": 7,
     "otro": {
      "club": "Espanyol",
      "src": "escudos-pf/Espa%C3%B1a/ESPANYOL.webp"
     },
     "monto": "€7.200.000",
     "anio": "1999/00"
    },
    {
     "id": "fernando-morientes-de-zaragoza",
     "jugador": "Fernando Morientes",
     "nivel": 7,
     "otro": {
      "club": "Zaragoza",
      "src": "escudos-pf/Espa%C3%B1a/Zaragoza.webp"
     },
     "monto": "€6.000.000",
     "anio": "1997/98"
    },
    {
     "id": "santiago-solari-de-atletico-de-madrid",
     "jugador": "Santiago Solari",
     "nivel": 7,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€3.500.000",
     "anio": "2000/01"
    },
    {
     "id": "jonathan-woodgate-de-newcastle",
     "jugador": "Jonathan Woodgate",
     "nivel": 7,
     "otro": {
      "club": "Newcastle",
      "src": "escudos-pf/Inglaterra/NEWCASTLE.webp"
     },
     "monto": "€18.300.000",
     "anio": "2004/05"
    },
    {
     "id": "robert-prosinecki-de-estrella-roja",
     "jugador": "Robert Prosinecki",
     "nivel": 7,
     "otro": {
      "club": "Estrella Roja",
      "src": null
     },
     "monto": "€8.000.000",
     "anio": "1991/92"
    }
   ]
  }
 },
 "el-cule": {
  "club": {
   "club": "Barcelona",
   "src": "escudos-pf/Espa%C3%B1a/BARCELONA.webp"
  },
  "ventas": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Muy fácil",
     "desc": "Las ventas que conoce todo el mundo."
    },
    {
     "id": 2,
     "titulo": "Fácil",
     "desc": "Las ventas que todos recuerdan."
    },
    {
     "id": 3,
     "titulo": "Media-fácil",
     "desc": "Figuras y pases grandes de los últimos años."
    },
    {
     "id": 4,
     "titulo": "Media",
     "desc": "Hay que acordarse de dónde vinieron o a dónde se fueron."
    },
    {
     "id": 5,
     "titulo": "Media-difícil",
     "desc": "Pases que pasaron más desapercibidos."
    },
    {
     "id": 6,
     "titulo": "Difícil",
     "desc": "Pocos se acuerdan, y algunos son de otra época."
    },
    {
     "id": 7,
     "titulo": "Muy difícil",
     "desc": "Para los que saben todo del club."
    }
   ],
   "pases": [
    {
     "id": "neymar-psg",
     "jugador": "Neymar",
     "nivel": 1,
     "otro": {
      "club": "PSG",
      "src": "escudos-pf/Francia/PSG.webp"
     },
     "monto": "€222.000.000",
     "anio": "2017/18"
    },
    {
     "id": "luis-figo-real-madrid",
     "jugador": "Luís Figo",
     "nivel": 1,
     "otro": {
      "club": "Real Madrid",
      "src": "escudos-pf/Espa%C3%B1a/REAL%20MADRID.webp"
     },
     "monto": "€60.000.000",
     "anio": "2000/01"
    },
    {
     "id": "ronaldinho-milan",
     "jugador": "Ronaldinho",
     "nivel": 1,
     "otro": {
      "club": "Milan",
      "src": "escudos-pf/Italia/MILAN.webp"
     },
     "monto": "€24.150.000",
     "anio": "2008/09"
    },
    {
     "id": "ronaldo-inter",
     "jugador": "Ronaldo",
     "nivel": 1,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€26.500.000",
     "anio": "1997/98"
    },
    {
     "id": "luis-suarez-atletico-de-madrid",
     "jugador": "Luis Suárez",
     "nivel": 1,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€9.000.000",
     "anio": "2020/21"
    },
    {
     "id": "diego-maradona-napoli",
     "jugador": "Diego Maradona",
     "nivel": 1,
     "otro": {
      "club": "Napoli",
      "src": "escudos-pf/Italia/NAPOLI.webp"
     },
     "monto": "€6.970.000",
     "anio": "1984/85"
    },
    {
     "id": "zlatan-ibrahimovic-milan",
     "jugador": "Zlatan Ibrahimović",
     "nivel": 1,
     "otro": {
      "club": "Milan",
      "src": "escudos-pf/Italia/MILAN.webp"
     },
     "monto": "€24.000.000",
     "anio": "2011/12"
    },
    {
     "id": "antoine-griezmann-atletico-de-madrid",
     "jugador": "Antoine Griezmann",
     "nivel": 1,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€22.000.000",
     "anio": "2023/24"
    },
    {
     "id": "ousmane-dembele-psg",
     "jugador": "Ousmane Dembélé",
     "nivel": 1,
     "otro": {
      "club": "PSG",
      "src": "escudos-pf/Francia/PSG.webp"
     },
     "monto": "€50.000.000",
     "anio": "2023/24"
    },
    {
     "id": "samuel-etoo-inter",
     "jugador": "Samuel Eto'o",
     "nivel": 1,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€20.000.000",
     "anio": "2009/10"
    },
    {
     "id": "philippe-coutinho-aston-villa",
     "jugador": "Philippe Coutinho",
     "nivel": 2,
     "otro": {
      "club": "Aston Villa",
      "src": "escudos-pf/Inglaterra/ASTON%20VILLA.webp"
     },
     "monto": "€20.000.000",
     "anio": "2022/23"
    },
    {
     "id": "alexis-sanchez-arsenal",
     "jugador": "Alexis Sánchez",
     "nivel": 2,
     "otro": {
      "club": "Arsenal",
      "src": "escudos-pf/Inglaterra/ARSENAL.webp"
     },
     "monto": "€42.500.000",
     "anio": "2014/15"
    },
    {
     "id": "cesc-fabregas-chelsea",
     "jugador": "Cesc Fàbregas",
     "nivel": 2,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€33.000.000",
     "anio": "2014/15"
    },
    {
     "id": "thiago-alcantara-bayern-munich",
     "jugador": "Thiago Alcántara",
     "nivel": 2,
     "otro": {
      "club": "Bayern Múnich",
      "src": "escudos-pf/Alemania/BAYERN%20M%C3%9CNICH.webp"
     },
     "monto": "€25.000.000",
     "anio": "2013/14"
    },
    {
     "id": "pedro-chelsea",
     "jugador": "Pedro",
     "nivel": 2,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€27.000.000",
     "anio": "2015/16"
    },
    {
     "id": "david-villa-atletico-de-madrid",
     "jugador": "David Villa",
     "nivel": 2,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€2.100.000",
     "anio": "2013/14"
    },
    {
     "id": "javier-mascherano-hebei-china-fortune",
     "jugador": "Javier Mascherano",
     "nivel": 2,
     "otro": {
      "club": "Hebei China Fortune",
      "src": null
     },
     "monto": "€5.500.000",
     "anio": "2017/18"
    },
    {
     "id": "ivan-rakitic-sevilla",
     "jugador": "Ivan Rakitić",
     "nivel": 2,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€3.500.000",
     "anio": "2020/21"
    },
    {
     "id": "arthur-melo-juventus",
     "jugador": "Arthur Melo",
     "nivel": 2,
     "otro": {
      "club": "Juventus",
      "src": "escudos-pf/Italia/JUVENTUS.webp"
     },
     "monto": "€80.600.000",
     "anio": "2020/21"
    },
    {
     "id": "yaya-toure-manchester-city",
     "jugador": "Yaya Touré",
     "nivel": 2,
     "otro": {
      "club": "Manchester City",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20CITY.webp"
     },
     "monto": "€30.000.000",
     "anio": "2010/11"
    },
    {
     "id": "hristo-stoichkov-parma",
     "jugador": "Hristo Stoichkov",
     "nivel": 3,
     "otro": {
      "club": "Parma",
      "src": "escudos-pf/Italia/PARMA.webp"
     },
     "monto": "€8.000.000",
     "anio": "1995/96"
    },
    {
     "id": "romario-flamengo",
     "jugador": "Romário",
     "nivel": 3,
     "otro": {
      "club": "Flamengo",
      "src": "escudos-pf/Brasil/FLAMENGO.webp"
     },
     "monto": "€6.000.000",
     "anio": "1994/95"
    },
    {
     "id": "juan-roman-riquelme-villarreal",
     "jugador": "Juan Román Riquelme",
     "nivel": 3,
     "otro": {
      "club": "Villarreal",
      "src": "escudos-pf/Espa%C3%B1a/VILLAREAL.webp"
     },
     "monto": "€8.000.000",
     "anio": "2005/06"
    },
    {
     "id": "deco-chelsea",
     "jugador": "Deco",
     "nivel": 3,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€10.000.000",
     "anio": "2008/09"
    },
    {
     "id": "ferran-torres-psg",
     "jugador": "Ferran Torres",
     "nivel": 3,
     "otro": {
      "club": "PSG",
      "src": "escudos-pf/Francia/PSG.webp"
     },
     "monto": "€48.500.000",
     "anio": "2026/27"
    },
    {
     "id": "ansu-fati-monaco",
     "jugador": "Ansu Fati",
     "nivel": 3,
     "otro": {
      "club": "Mónaco",
      "src": "escudos-pf/Francia/M%C3%93NACO.webp"
     },
     "monto": "€11.000.000",
     "anio": "2026/27"
    },
    {
     "id": "pierre-emerick-aubameyang-chelsea",
     "jugador": "Pierre-Emerick Aubameyang",
     "nivel": 3,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€12.000.000",
     "anio": "2022/23"
    },
    {
     "id": "memphis-depay-atletico-de-madrid",
     "jugador": "Memphis Depay",
     "nivel": 3,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€3.000.000",
     "anio": "2022/23"
    },
    {
     "id": "gianluca-zambrotta-milan",
     "jugador": "Gianluca Zambrotta",
     "nivel": 3,
     "otro": {
      "club": "Milan",
      "src": "escudos-pf/Italia/MILAN.webp"
     },
     "monto": "€10.500.000",
     "anio": "2008/09"
    },
    {
     "id": "ronald-koeman-feyenoord",
     "jugador": "Ronald Koeman",
     "nivel": 3,
     "otro": {
      "club": "Feyenoord",
      "src": "escudos-pf/Holanda/FEYENOORD.webp"
     },
     "monto": "€2.000.000",
     "anio": "1995/96"
    },
    {
     "id": "gary-lineker-tottenham",
     "jugador": "Gary Lineker",
     "nivel": 4,
     "otro": {
      "club": "Tottenham",
      "src": "escudos-pf/Inglaterra/TOTTENHAM.webp"
     },
     "monto": "€1.680.000",
     "anio": "1989/90"
    },
    {
     "id": "gheorghe-hagi-galatasaray",
     "jugador": "Gheorghe Hagi",
     "nivel": 4,
     "otro": {
      "club": "Galatasaray",
      "src": "escudos-pf/Resto%20del%20mundo/Galatasaray.webp"
     },
     "monto": "€3.750.000",
     "anio": "1996/97"
    },
    {
     "id": "laurent-blanc-marsella",
     "jugador": "Laurent Blanc",
     "nivel": 4,
     "otro": {
      "club": "Marsella",
      "src": "escudos-pf/Francia/OLYMPIQUE%20MARSELLA.webp"
     },
     "monto": "€2.500.000",
     "anio": "1997/98"
    },
    {
     "id": "mark-van-bommel-bayern-munich",
     "jugador": "Mark van Bommel",
     "nivel": 4,
     "otro": {
      "club": "Bayern Múnich",
      "src": "escudos-pf/Alemania/BAYERN%20M%C3%9CNICH.webp"
     },
     "monto": "€6.000.000",
     "anio": "2006/07"
    },
    {
     "id": "paulinho-guangzhou-evergrande",
     "jugador": "Paulinho",
     "nivel": 4,
     "otro": {
      "club": "Guangzhou Evergrande",
      "src": "escudos-pf/Resto%20del%20mundo/GUANGZHOU%20EVERGRANDE.webp"
     },
     "monto": "€42.000.000",
     "anio": "2018/19"
    },
    {
     "id": "vitor-roque-palmeiras",
     "jugador": "Vitor Roque",
     "nivel": 4,
     "otro": {
      "club": "Palmeiras",
      "src": "escudos-pf/Brasil/PALMEIRAS.webp"
     },
     "monto": "€25.500.000",
     "anio": "2024/25"
    },
    {
     "id": "franck-kessie-al-ahli",
     "jugador": "Franck Kessié",
     "nivel": 4,
     "otro": {
      "club": "Al-Ahli",
      "src": null
     },
     "monto": "€12.500.000",
     "anio": "2023/24"
    },
    {
     "id": "claudio-bravo-manchester-city",
     "jugador": "Claudio Bravo",
     "nivel": 4,
     "otro": {
      "club": "Manchester City",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20CITY.webp"
     },
     "monto": "€18.000.000",
     "anio": "2016/17"
    },
    {
     "id": "yerry-mina-everton",
     "jugador": "Yerry Mina",
     "nivel": 4,
     "otro": {
      "club": "Everton",
      "src": "escudos-pf/Inglaterra/EVERTON.webp"
     },
     "monto": "€30.250.000",
     "anio": "2018/19"
    },
    {
     "id": "marc-cucurella-getafe",
     "jugador": "Marc Cucurella",
     "nivel": 4,
     "otro": {
      "club": "Getafe",
      "src": "escudos-pf/Espa%C3%B1a/GETAFE.webp"
     },
     "monto": "€11.800.000",
     "anio": "2020/21"
    },
    {
     "id": "mark-hughes-manchester-united",
     "jugador": "Mark Hughes",
     "nivel": 5,
     "otro": {
      "club": "Manchester United",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20UNITED.webp"
     },
     "monto": "€2.000.000",
     "anio": "1988/89"
    },
    {
     "id": "malcom-zenit",
     "jugador": "Malcom",
     "nivel": 5,
     "otro": {
      "club": "Zenit",
      "src": "escudos-pf/Resto%20del%20mundo/ZENIT.webp"
     },
     "monto": "€41.500.000",
     "anio": "2019/20"
    },
    {
     "id": "jasper-cillessen-valencia",
     "jugador": "Jasper Cillessen",
     "nivel": 5,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€35.000.000",
     "anio": "2019/20"
    },
    {
     "id": "luis-garcia-liverpool",
     "jugador": "Luis García",
     "nivel": 5,
     "otro": {
      "club": "Liverpool",
      "src": "escudos-pf/Inglaterra/LIVERPOOL.webp"
     },
     "monto": "€8.750.000",
     "anio": "2004/05"
    },
    {
     "id": "andre-gomes-everton",
     "jugador": "André Gomes",
     "nivel": 5,
     "otro": {
      "club": "Everton",
      "src": "escudos-pf/Inglaterra/EVERTON.webp"
     },
     "monto": "€25.000.000",
     "anio": "2019/20"
    },
    {
     "id": "emerson-royal-tottenham",
     "jugador": "Emerson Royal",
     "nivel": 5,
     "otro": {
      "club": "Tottenham",
      "src": "escudos-pf/Inglaterra/TOTTENHAM.webp"
     },
     "monto": "€25.000.000",
     "anio": "2021/22"
    },
    {
     "id": "lucas-digne-everton",
     "jugador": "Lucas Digne",
     "nivel": 5,
     "otro": {
      "club": "Everton",
      "src": "escudos-pf/Inglaterra/EVERTON.webp"
     },
     "monto": "€20.200.000",
     "anio": "2018/19"
    },
    {
     "id": "nico-gonzalez-oporto",
     "jugador": "Nico González",
     "nivel": 5,
     "otro": {
      "club": "Oporto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€21.200.000",
     "anio": "2023/24"
    },
    {
     "id": "francisco-trincao-sporting-de-lisboa",
     "jugador": "Francisco Trincão",
     "nivel": 5,
     "otro": {
      "club": "Sporting de Lisboa",
      "src": "escudos-pf/Portugal/SPORTING%20LISBOA.webp"
     },
     "monto": "€18.000.000",
     "anio": "2023/24"
    },
    {
     "id": "paco-alcacer-borussia-dortmund",
     "jugador": "Paco Alcácer",
     "nivel": 5,
     "otro": {
      "club": "Borussia Dortmund",
      "src": "escudos-pf/Alemania/BORUSSIA%20DORTMUND.webp"
     },
     "monto": "€21.000.000",
     "anio": "2019/20"
    },
    {
     "id": "bojan-krkic-roma",
     "jugador": "Bojan Krkic",
     "nivel": 6,
     "otro": {
      "club": "Roma",
      "src": "escudos-pf/Italia/ROMA.webp"
     },
     "monto": "€12.000.000",
     "anio": "2011/12"
    },
    {
     "id": "gerard-deulofeu-watford",
     "jugador": "Gerard Deulofeu",
     "nivel": 6,
     "otro": {
      "club": "Watford",
      "src": "escudos-pf/Inglaterra/WATFORD.webp"
     },
     "monto": "€13.000.000",
     "anio": "2018/19"
    },
    {
     "id": "thiago-motta-atletico-de-madrid",
     "jugador": "Thiago Motta",
     "nivel": 6,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€2.000.000",
     "anio": "2007/08"
    },
    {
     "id": "eidur-gudjohnsen-monaco",
     "jugador": "Eidur Gudjohnsen",
     "nivel": 6,
     "otro": {
      "club": "Mónaco",
      "src": "escudos-pf/Francia/M%C3%93NACO.webp"
     },
     "monto": "€2.000.000",
     "anio": "2009/10"
    },
    {
     "id": "marc-bartra-borussia-dortmund",
     "jugador": "Marc Bartra",
     "nivel": 6,
     "otro": {
      "club": "Borussia Dortmund",
      "src": "escudos-pf/Alemania/BORUSSIA%20DORTMUND.webp"
     },
     "monto": "€8.000.000",
     "anio": "2016/17"
    },
    {
     "id": "maxwell-psg",
     "jugador": "Maxwell",
     "nivel": 6,
     "otro": {
      "club": "PSG",
      "src": "escudos-pf/Francia/PSG.webp"
     },
     "monto": "€3.500.000",
     "anio": "2011/12"
    },
    {
     "id": "adriano-besiktas",
     "jugador": "Adriano",
     "nivel": 6,
     "otro": {
      "club": "Beşiktaş",
      "src": "escudos-pf/Resto%20del%20mundo/BE%C5%9EIKTA%C5%9E.webp"
     },
     "monto": "€2.300.000",
     "anio": "2016/17"
    },
    {
     "id": "ricardo-quaresma-oporto",
     "jugador": "Ricardo Quaresma",
     "nivel": 6,
     "otro": {
      "club": "Oporto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€6.000.000",
     "anio": "2004/05"
    },
    {
     "id": "simao-benfica",
     "jugador": "Simão",
     "nivel": 6,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€12.910.000",
     "anio": "2001/02"
    },
    {
     "id": "martin-caceres-sevilla",
     "jugador": "Martín Cáceres",
     "nivel": 6,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€3.000.000",
     "anio": "2011/12"
    },
    {
     "id": "juliano-belletti-chelsea",
     "jugador": "Juliano Belletti",
     "nivel": 7,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€5.500.000",
     "anio": "2007/08"
    },
    {
     "id": "ludovic-giuly-roma",
     "jugador": "Ludovic Giuly",
     "nivel": 7,
     "otro": {
      "club": "Roma",
      "src": "escudos-pf/Italia/ROMA.webp"
     },
     "monto": "€4.500.000",
     "anio": "2007/08"
    },
    {
     "id": "emmanuel-petit-chelsea",
     "jugador": "Emmanuel Petit",
     "nivel": 7,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€11.500.000",
     "anio": "2001/02"
    },
    {
     "id": "ronald-de-boer-rangers",
     "jugador": "Ronald de Boer",
     "nivel": 7,
     "otro": {
      "club": "Rangers",
      "src": "escudos-pf/Resto%20del%20mundo/RANGERS.webp"
     },
     "monto": "€5.500.000",
     "anio": "2000/01"
    },
    {
     "id": "mikel-arteta-rangers",
     "jugador": "Mikel Arteta",
     "nivel": 7,
     "otro": {
      "club": "Rangers",
      "src": "escudos-pf/Resto%20del%20mundo/RANGERS.webp"
     },
     "monto": "€7.900.000",
     "anio": "2002/03"
    },
    {
     "id": "andoni-zubizarreta-valencia",
     "jugador": "Andoni Zubizarreta",
     "nivel": 7,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€2.100.000",
     "anio": "1994/95"
    },
    {
     "id": "ivan-de-la-pena-lazio",
     "jugador": "Iván de la Peña",
     "nivel": 7,
     "otro": {
      "club": "Lazio",
      "src": "escudos-pf/Italia/LAZIO.webp"
     },
     "monto": "€15.000.000",
     "anio": "1998/99"
    },
    {
     "id": "nelson-semedo-wolverhampton",
     "jugador": "Nélson Semedo",
     "nivel": 7,
     "otro": {
      "club": "Wolverhampton",
      "src": "escudos-pf/Inglaterra/WOLVES.webp"
     },
     "monto": "€32.000.000",
     "anio": "2020/21"
    },
    {
     "id": "giovani-dos-santos-tottenham",
     "jugador": "Giovani dos Santos",
     "nivel": 7,
     "otro": {
      "club": "Tottenham",
      "src": "escudos-pf/Inglaterra/TOTTENHAM.webp"
     },
     "monto": "€6.000.000",
     "anio": "2008/09"
    },
    {
     "id": "robert-prosinecki-sevilla",
     "jugador": "Robert Prosinecki",
     "nivel": 7,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€1.670.000",
     "anio": "1996/97"
    }
   ]
  },
  "compras": {
   "niveles": [
    {
     "id": 1,
     "titulo": "Muy fácil",
     "desc": "Las compras que conoce todo el mundo."
    },
    {
     "id": 2,
     "titulo": "Fácil",
     "desc": "Las compras que todos recuerdan."
    },
    {
     "id": 3,
     "titulo": "Media-fácil",
     "desc": "Figuras y pases grandes de los últimos años."
    },
    {
     "id": 4,
     "titulo": "Media",
     "desc": "Hay que acordarse de dónde vinieron o a dónde se fueron."
    },
    {
     "id": 5,
     "titulo": "Media-difícil",
     "desc": "Pases que pasaron más desapercibidos."
    },
    {
     "id": 6,
     "titulo": "Difícil",
     "desc": "Pocos se acuerdan, y algunos son de otra época."
    },
    {
     "id": 7,
     "titulo": "Muy difícil",
     "desc": "Para los que saben todo del club."
    }
   ],
   "pases": [
    {
     "id": "neymar-de-santos",
     "jugador": "Neymar",
     "nivel": 1,
     "otro": {
      "club": "Santos",
      "src": "escudos-pf/Brasil/SANTOS.webp"
     },
     "monto": "€88.000.000",
     "anio": "2013/14"
    },
    {
     "id": "luis-suarez-de-liverpool",
     "jugador": "Luis Suárez",
     "nivel": 1,
     "otro": {
      "club": "Liverpool",
      "src": "escudos-pf/Inglaterra/LIVERPOOL.webp"
     },
     "monto": "€81.720.000",
     "anio": "2014/15"
    },
    {
     "id": "antoine-griezmann-de-atletico-de-madrid",
     "jugador": "Antoine Griezmann",
     "nivel": 1,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€120.000.000",
     "anio": "2019/20"
    },
    {
     "id": "ousmane-dembele-de-borussia-dortmund",
     "jugador": "Ousmane Dembélé",
     "nivel": 1,
     "otro": {
      "club": "Borussia Dortmund",
      "src": "escudos-pf/Alemania/BORUSSIA%20DORTMUND.webp"
     },
     "monto": "€148.000.000",
     "anio": "2017/18"
    },
    {
     "id": "philippe-coutinho-de-liverpool",
     "jugador": "Philippe Coutinho",
     "nivel": 1,
     "otro": {
      "club": "Liverpool",
      "src": "escudos-pf/Inglaterra/LIVERPOOL.webp"
     },
     "monto": "€135.000.000",
     "anio": "2017/18"
    },
    {
     "id": "robert-lewandowski-de-bayern-munich",
     "jugador": "Robert Lewandowski",
     "nivel": 1,
     "otro": {
      "club": "Bayern Múnich",
      "src": "escudos-pf/Alemania/BAYERN%20M%C3%9CNICH.webp"
     },
     "monto": "€45.000.000",
     "anio": "2022/23"
    },
    {
     "id": "ronaldinho-de-psg",
     "jugador": "Ronaldinho",
     "nivel": 1,
     "otro": {
      "club": "PSG",
      "src": "escudos-pf/Francia/PSG.webp"
     },
     "monto": "€32.250.000",
     "anio": "2003/04"
    },
    {
     "id": "zlatan-ibrahimovic-de-inter",
     "jugador": "Zlatan Ibrahimović",
     "nivel": 1,
     "otro": {
      "club": "Inter",
      "src": "escudos-pf/Italia/INTER.webp"
     },
     "monto": "€69.500.000",
     "anio": "2009/10"
    },
    {
     "id": "frenkie-de-jong-de-ajax",
     "jugador": "Frenkie de Jong",
     "nivel": 1,
     "otro": {
      "club": "Ajax",
      "src": "escudos-pf/Holanda/AJAX.webp"
     },
     "monto": "€86.000.000",
     "anio": "2019/20"
    },
    {
     "id": "raphinha-de-leeds",
     "jugador": "Raphinha",
     "nivel": 1,
     "otro": {
      "club": "Leeds",
      "src": "escudos-pf/Inglaterra/LEEDS%20UNITED.webp"
     },
     "monto": "€58.000.000",
     "anio": "2022/23"
    },
    {
     "id": "thierry-henry-de-arsenal",
     "jugador": "Thierry Henry",
     "nivel": 2,
     "otro": {
      "club": "Arsenal",
      "src": "escudos-pf/Inglaterra/ARSENAL.webp"
     },
     "monto": "€24.000.000",
     "anio": "2007/08"
    },
    {
     "id": "ronaldo-de-psv",
     "jugador": "Ronaldo",
     "nivel": 2,
     "otro": {
      "club": "PSV",
      "src": "escudos-pf/Holanda/PSV.webp"
     },
     "monto": "€15.000.000",
     "anio": "1996/97"
    },
    {
     "id": "samuel-etoo-de-mallorca",
     "jugador": "Samuel Eto'o",
     "nivel": 2,
     "otro": {
      "club": "Mallorca",
      "src": "escudos-pf/Espa%C3%B1a/MALLORCA.webp"
     },
     "monto": "€27.000.000",
     "anio": "2004/05"
    },
    {
     "id": "pedri-de-las-palmas",
     "jugador": "Pedri",
     "nivel": 2,
     "otro": {
      "club": "Las Palmas",
      "src": "escudos-pf/Espa%C3%B1a/LAS%20PALMAS.webp"
     },
     "monto": "€23.000.000",
     "anio": "2019/20"
    },
    {
     "id": "dani-olmo-de-leipzig",
     "jugador": "Dani Olmo",
     "nivel": 2,
     "otro": {
      "club": "Leipzig",
      "src": "escudos-pf/Alemania/RB%20LEIPZIG.webp"
     },
     "monto": "€61.000.000",
     "anio": "2024/25"
    },
    {
     "id": "rodri-de-manchester-city",
     "jugador": "Rodri",
     "nivel": 2,
     "otro": {
      "club": "Manchester City",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20CITY.webp"
     },
     "monto": "€60.000.000",
     "anio": "2026/27"
    },
    {
     "id": "jules-kounde-de-sevilla",
     "jugador": "Jules Koundé",
     "nivel": 2,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€50.000.000",
     "anio": "2022/23"
    },
    {
     "id": "ferran-torres-de-manchester-city",
     "jugador": "Ferran Torres",
     "nivel": 2,
     "otro": {
      "club": "Manchester City",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20CITY.webp"
     },
     "monto": "€55.000.000",
     "anio": "2021/22"
    },
    {
     "id": "rivaldo-de-deportivo-la-coruna",
     "jugador": "Rivaldo",
     "nivel": 2,
     "otro": {
      "club": "Deportivo La Coruña",
      "src": "escudos-pf/Espa%C3%B1a/DEPORTIVO%20LA%20CORU%C3%91A.webp"
     },
     "monto": "€23.500.000",
     "anio": "1997/98"
    },
    {
     "id": "diego-maradona-de-argentinos-juniors",
     "jugador": "Diego Maradona",
     "nivel": 2,
     "otro": {
      "club": "Argentinos Juniors",
      "src": "escudos-pf/Argentina/Argentinos%20Jrs.webp"
     },
     "monto": "€7.300.000",
     "anio": "1982/83"
    },
    {
     "id": "david-villa-de-valencia",
     "jugador": "David Villa",
     "nivel": 3,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€40.000.000",
     "anio": "2010/11"
    },
    {
     "id": "cesc-fabregas-de-arsenal",
     "jugador": "Cesc Fàbregas",
     "nivel": 3,
     "otro": {
      "club": "Arsenal",
      "src": "escudos-pf/Inglaterra/ARSENAL.webp"
     },
     "monto": "€34.000.000",
     "anio": "2011/12"
    },
    {
     "id": "dani-alves-de-sevilla",
     "jugador": "Dani Alves",
     "nivel": 3,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€35.500.000",
     "anio": "2008/09"
    },
    {
     "id": "javier-mascherano-de-liverpool",
     "jugador": "Javier Mascherano",
     "nivel": 3,
     "otro": {
      "club": "Liverpool",
      "src": "escudos-pf/Inglaterra/LIVERPOOL.webp"
     },
     "monto": "€20.000.000",
     "anio": "2010/11"
    },
    {
     "id": "arturo-vidal-de-bayern-munich",
     "jugador": "Arturo Vidal",
     "nivel": 3,
     "otro": {
      "club": "Bayern Múnich",
      "src": "escudos-pf/Alemania/BAYERN%20M%C3%9CNICH.webp"
     },
     "monto": "€18.000.000",
     "anio": "2018/19"
    },
    {
     "id": "ivan-rakitic-de-sevilla",
     "jugador": "Ivan Rakitić",
     "nivel": 3,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€18.000.000",
     "anio": "2014/15"
    },
    {
     "id": "jordi-alba-de-valencia",
     "jugador": "Jordi Alba",
     "nivel": 3,
     "otro": {
      "club": "Valencia",
      "src": "escudos-pf/Espa%C3%B1a/VALENCIA.webp"
     },
     "monto": "€14.000.000",
     "anio": "2012/13"
    },
    {
     "id": "gerard-pique-de-manchester-united",
     "jugador": "Gerard Piqué",
     "nivel": 3,
     "otro": {
      "club": "Manchester United",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20UNITED.webp"
     },
     "monto": "€5.000.000",
     "anio": "2008/09"
    },
    {
     "id": "marc-andre-ter-stegen-de-borussia-monchengladbach",
     "jugador": "Marc-André ter Stegen",
     "nivel": 3,
     "otro": {
      "club": "Borussia Mönchengladbach",
      "src": "escudos-pf/Alemania/BORUSSIA%20M%C3%96NCHENGLADBACH.webp"
     },
     "monto": "€12.000.000",
     "anio": "2014/15"
    },
    {
     "id": "johan-cruyff-de-ajax",
     "jugador": "Johan Cruyff",
     "nivel": 3,
     "otro": {
      "club": "Ajax",
      "src": "escudos-pf/Holanda/AJAX.webp"
     },
     "monto": "€1.900.000",
     "anio": "1973/74"
    },
    {
     "id": "luis-figo-de-sporting-de-lisboa",
     "jugador": "Luís Figo",
     "nivel": 4,
     "otro": {
      "club": "Sporting de Lisboa",
      "src": "escudos-pf/Portugal/SPORTING%20LISBOA.webp"
     },
     "monto": "€2.500.000",
     "anio": "1995/96"
    },
    {
     "id": "romario-de-psv",
     "jugador": "Romário",
     "nivel": 4,
     "otro": {
      "club": "PSV",
      "src": "escudos-pf/Holanda/PSV.webp"
     },
     "monto": "€8.000.000",
     "anio": "1993/94"
    },
    {
     "id": "hristo-stoichkov-de-cska-sofia",
     "jugador": "Hristo Stoichkov",
     "nivel": 4,
     "otro": {
      "club": "CSKA Sofía",
      "src": null
     },
     "monto": "€2.400.000",
     "anio": "1990/91"
    },
    {
     "id": "michael-laudrup-de-juventus",
     "jugador": "Michael Laudrup",
     "nivel": 4,
     "otro": {
      "club": "Juventus",
      "src": "escudos-pf/Italia/JUVENTUS.webp"
     },
     "monto": "€3.000.000",
     "anio": "1989/90"
    },
    {
     "id": "ronald-koeman-de-psv",
     "jugador": "Ronald Koeman",
     "nivel": 4,
     "otro": {
      "club": "PSV",
      "src": "escudos-pf/Holanda/PSV.webp"
     },
     "monto": "€5.680.000",
     "anio": "1989/90"
    },
    {
     "id": "juan-roman-riquelme-de-boca-juniors",
     "jugador": "Juan Román Riquelme",
     "nivel": 4,
     "otro": {
      "club": "Boca Juniors",
      "src": "escudos-pf/Argentina/BOCA%20JUNIORS.webp"
     },
     "monto": "€11.000.000",
     "anio": "2002/03"
    },
    {
     "id": "javier-saviola-de-river-plate",
     "jugador": "Javier Saviola",
     "nivel": 4,
     "otro": {
      "club": "River Plate",
      "src": "escudos-pf/Argentina/RIVER.webp"
     },
     "monto": "€35.900.000",
     "anio": "2001/02"
    },
    {
     "id": "miralem-pjanic-de-juventus",
     "jugador": "Miralem Pjanić",
     "nivel": 4,
     "otro": {
      "club": "Juventus",
      "src": "escudos-pf/Italia/JUVENTUS.webp"
     },
     "monto": "€60.000.000",
     "anio": "2020/21"
    },
    {
     "id": "anthony-gordon-de-newcastle",
     "jugador": "Anthony Gordon",
     "nivel": 4,
     "otro": {
      "club": "Newcastle",
      "src": "escudos-pf/Inglaterra/NEWCASTLE.webp"
     },
     "monto": "€80.000.000",
     "anio": "2026/27"
    },
    {
     "id": "patrick-kluivert-de-milan",
     "jugador": "Patrick Kluivert",
     "nivel": 4,
     "otro": {
      "club": "Milan",
      "src": "escudos-pf/Italia/MILAN.webp"
     },
     "monto": "€12.600.000",
     "anio": "1998/99"
    },
    {
     "id": "deco-de-oporto",
     "jugador": "Deco",
     "nivel": 5,
     "otro": {
      "club": "Oporto",
      "src": "escudos-pf/Portugal/PORTO.webp"
     },
     "monto": "€21.000.000",
     "anio": "2004/05"
    },
    {
     "id": "yaya-toure-de-monaco",
     "jugador": "Yaya Touré",
     "nivel": 5,
     "otro": {
      "club": "Mónaco",
      "src": "escudos-pf/Francia/M%C3%93NACO.webp"
     },
     "monto": "€9.000.000",
     "anio": "2007/08"
    },
    {
     "id": "lilian-thuram-de-juventus",
     "jugador": "Lilian Thuram",
     "nivel": 5,
     "otro": {
      "club": "Juventus",
      "src": "escudos-pf/Italia/JUVENTUS.webp"
     },
     "monto": "€5.000.000",
     "anio": "2006/07"
    },
    {
     "id": "alexis-sanchez-de-udinese",
     "jugador": "Alexis Sánchez",
     "nivel": 5,
     "otro": {
      "club": "Udinese",
      "src": "escudos-pf/Italia/UDINESE.webp"
     },
     "monto": "€26.000.000",
     "anio": "2011/12"
    },
    {
     "id": "gianluca-zambrotta-de-juventus",
     "jugador": "Gianluca Zambrotta",
     "nivel": 5,
     "otro": {
      "club": "Juventus",
      "src": "escudos-pf/Italia/JUVENTUS.webp"
     },
     "monto": "€14.000.000",
     "anio": "2006/07"
    },
    {
     "id": "eric-abidal-de-lyon",
     "jugador": "Éric Abidal",
     "nivel": 5,
     "otro": {
      "club": "Lyon",
      "src": "escudos-pf/Francia/OLYMPIQUE%20LYON.webp"
     },
     "monto": "€15.000.000",
     "anio": "2007/08"
    },
    {
     "id": "mark-hughes-de-manchester-united",
     "jugador": "Mark Hughes",
     "nivel": 5,
     "otro": {
      "club": "Manchester United",
      "src": "escudos-pf/Inglaterra/MANCHESTER%20UNITED.webp"
     },
     "monto": "€3.000.000",
     "anio": "1986/87"
    },
    {
     "id": "gabriel-jesus-de-arsenal",
     "jugador": "Gabriel Jesus",
     "nivel": 5,
     "otro": {
      "club": "Arsenal",
      "src": "escudos-pf/Inglaterra/ARSENAL.webp"
     },
     "monto": "€10.000.000",
     "anio": "2026/27"
    },
    {
     "id": "joan-garcia-de-espanyol",
     "jugador": "Joan García",
     "nivel": 5,
     "otro": {
      "club": "Espanyol",
      "src": "escudos-pf/Espa%C3%B1a/ESPANYOL.webp"
     },
     "monto": "€25.000.000",
     "anio": "2025/26"
    },
    {
     "id": "marc-overmars-de-arsenal",
     "jugador": "Marc Overmars",
     "nivel": 5,
     "otro": {
      "club": "Arsenal",
      "src": "escudos-pf/Inglaterra/ARSENAL.webp"
     },
     "monto": "€29.300.000",
     "anio": "2000/01"
    },
    {
     "id": "gary-lineker-de-everton",
     "jugador": "Gary Lineker",
     "nivel": 6,
     "otro": {
      "club": "Everton",
      "src": "escudos-pf/Inglaterra/EVERTON.webp"
     },
     "monto": "€3.200.000",
     "anio": "1986/87"
    },
    {
     "id": "gheorghe-hagi-de-brescia",
     "jugador": "Gheorghe Hagi",
     "nivel": 6,
     "otro": {
      "club": "Brescia",
      "src": "escudos-pf/Italia/BRESCIA.webp"
     },
     "monto": "€4.000.000",
     "anio": "1994/95"
    },
    {
     "id": "arda-turan-de-atletico-de-madrid",
     "jugador": "Arda Turan",
     "nivel": 6,
     "otro": {
      "club": "Atlético de Madrid",
      "src": "escudos-pf/Espa%C3%B1a/Atl%C3%A9tico%20Madrid.webp"
     },
     "monto": "€34.000.000",
     "anio": "2015/16"
    },
    {
     "id": "paulinho-de-guangzhou-evergrande",
     "jugador": "Paulinho",
     "nivel": 6,
     "otro": {
      "club": "Guangzhou Evergrande",
      "src": "escudos-pf/Resto%20del%20mundo/GUANGZHOU%20EVERGRANDE.webp"
     },
     "monto": "€40.000.000",
     "anio": "2017/18"
    },
    {
     "id": "arthur-melo-de-gremio",
     "jugador": "Arthur Melo",
     "nivel": 6,
     "otro": {
      "club": "Grêmio",
      "src": "escudos-pf/Brasil/GREMIO.webp"
     },
     "monto": "€31.000.000",
     "anio": "2018/19"
    },
    {
     "id": "thomas-vermaelen-de-arsenal",
     "jugador": "Thomas Vermaelen",
     "nivel": 6,
     "otro": {
      "club": "Arsenal",
      "src": "escudos-pf/Inglaterra/ARSENAL.webp"
     },
     "monto": "€19.000.000",
     "anio": "2014/15"
    },
    {
     "id": "samuel-umtiti-de-lyon",
     "jugador": "Samuel Umtiti",
     "nivel": 6,
     "otro": {
      "club": "Lyon",
      "src": "escudos-pf/Francia/OLYMPIQUE%20LYON.webp"
     },
     "monto": "€25.000.000",
     "anio": "2016/17"
    },
    {
     "id": "malcom-de-burdeos",
     "jugador": "Malcom",
     "nivel": 6,
     "otro": {
      "club": "Burdeos",
      "src": "escudos-pf/Francia/BURDEOS.webp"
     },
     "monto": "€41.000.000",
     "anio": "2018/19"
    },
    {
     "id": "vitor-roque-de-athletico-paranaense",
     "jugador": "Vitor Roque",
     "nivel": 6,
     "otro": {
      "club": "Athletico Paranaense",
      "src": "escudos-pf/Brasil/ATHLETICO%20PARANAENSE.webp"
     },
     "monto": "€30.000.000",
     "anio": "2023/24"
    },
    {
     "id": "karim-adeyemi-de-borussia-dortmund",
     "jugador": "Karim Adeyemi",
     "nivel": 6,
     "otro": {
      "club": "Borussia Dortmund",
      "src": "escudos-pf/Alemania/BORUSSIA%20DORTMUND.webp"
     },
     "monto": "€22.000.000",
     "anio": "2026/27"
    },
    {
     "id": "rafa-marquez-de-monaco",
     "jugador": "Rafa Márquez",
     "nivel": 7,
     "otro": {
      "club": "Mónaco",
      "src": "escudos-pf/Francia/M%C3%93NACO.webp"
     },
     "monto": "€5.250.000",
     "anio": "2003/04"
    },
    {
     "id": "aleksandr-hleb-de-arsenal",
     "jugador": "Aleksandr Hleb",
     "nivel": 7,
     "otro": {
      "club": "Arsenal",
      "src": "escudos-pf/Inglaterra/ARSENAL.webp"
     },
     "monto": "€17.000.000",
     "anio": "2008/09"
    },
    {
     "id": "ludovic-giuly-de-monaco",
     "jugador": "Ludovic Giuly",
     "nivel": 7,
     "otro": {
      "club": "Mónaco",
      "src": "escudos-pf/Francia/M%C3%93NACO.webp"
     },
     "monto": "€8.500.000",
     "anio": "2004/05"
    },
    {
     "id": "alex-song-de-arsenal",
     "jugador": "Alex Song",
     "nivel": 7,
     "otro": {
      "club": "Arsenal",
      "src": "escudos-pf/Inglaterra/ARSENAL.webp"
     },
     "monto": "€19.000.000",
     "anio": "2012/13"
    },
    {
     "id": "eidur-gudjohnsen-de-chelsea",
     "jugador": "Eidur Gudjohnsen",
     "nivel": 7,
     "otro": {
      "club": "Chelsea",
      "src": "escudos-pf/Inglaterra/CHELSEA.webp"
     },
     "monto": "€12.000.000",
     "anio": "2006/07"
    },
    {
     "id": "claudio-bravo-de-real-sociedad",
     "jugador": "Claudio Bravo",
     "nivel": 7,
     "otro": {
      "club": "Real Sociedad",
      "src": "escudos-pf/Espa%C3%B1a/REAL%20SOCIEDAD.webp"
     },
     "monto": "€12.000.000",
     "anio": "2014/15"
    },
    {
     "id": "nelson-semedo-de-benfica",
     "jugador": "Nélson Semedo",
     "nivel": 7,
     "otro": {
      "club": "Benfica",
      "src": "escudos-pf/Portugal/BENFICA.webp"
     },
     "monto": "€35.700.000",
     "anio": "2017/18"
    },
    {
     "id": "clement-lenglet-de-sevilla",
     "jugador": "Clément Lenglet",
     "nivel": 7,
     "otro": {
      "club": "Sevilla",
      "src": "escudos-pf/Espa%C3%B1a/SEVILLA.webp"
     },
     "monto": "€35.900.000",
     "anio": "2018/19"
    },
    {
     "id": "laurent-blanc-de-auxerre",
     "jugador": "Laurent Blanc",
     "nivel": 7,
     "otro": {
      "club": "Auxerre",
      "src": "escudos-pf/Francia/AUXERRE.webp"
     },
     "monto": "€4.600.000",
     "anio": "1996/97"
    },
    {
     "id": "gabriel-milito-de-real-zaragoza",
     "jugador": "Gabriel Milito",
     "nivel": 7,
     "otro": {
      "club": "Real Zaragoza",
      "src": "escudos-pf/Espa%C3%B1a/Zaragoza.webp"
     },
     "monto": "€20.000.000",
     "anio": "2007/08"
    }
   ]
  }
 }
};
