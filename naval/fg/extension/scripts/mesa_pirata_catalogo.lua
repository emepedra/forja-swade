-- Gerado por naval/fg/gerar-catalogo.cjs
catalog = {
 ["schema"] = 1,
 ["ships"] = {
  {
   ["id"] = "escuna",
   ["name"] = "Escuna",
   ["role"] = "Explora\195\167\195\163o, reconhecimento e fuga.",
   ["idealMin"] = 8,
   ["maxCrew"] = 15,
   ["cp"] = 4,
   ["toughness"] = 11,
   ["armor"] = 3,
   ["wounds"] = 3,
   ["move"] = 20,
   ["rateMin"] = 1,
   ["rateMax"] = 2,
   ["em"] = 4,
   ["cargo"] = "Muito baixa"
  },
  {
   ["id"] = "brig",
   ["name"] = "Brig",
   ["role"] = "Navio vers\195\161til de combate e abordagens.",
   ["idealMin"] = 10,
   ["maxCrew"] = 25,
   ["cp"] = 6,
   ["toughness"] = 13,
   ["armor"] = 4,
   ["wounds"] = 3,
   ["move"] = 20,
   ["rateMin"] = 1,
   ["rateMax"] = 3,
   ["em"] = 6,
   ["cargo"] = "M\195\169dia"
  },
  {
   ["id"] = "navio-pirata",
   ["name"] = "Navio Pirata",
   ["role"] = "Abordagem, saque e fuga.",
   ["idealMin"] = 20,
   ["maxCrew"] = 30,
   ["cp"] = 7,
   ["toughness"] = 13,
   ["armor"] = 3,
   ["wounds"] = 3,
   ["move"] = 15,
   ["rateMin"] = 2,
   ["rateMax"] = 3,
   ["em"] = 7,
   ["cargo"] = "Boa"
  },
  {
   ["id"] = "fragata",
   ["name"] = "Fragata",
   ["role"] = "Principal navio militar.",
   ["idealMin"] = 25,
   ["maxCrew"] = 50,
   ["cp"] = 8,
   ["toughness"] = 15,
   ["armor"] = 5,
   ["wounds"] = 4,
   ["move"] = 15,
   ["rateMin"] = 2,
   ["rateMax"] = 4,
   ["em"] = 8,
   ["cargo"] = "M\195\169dia"
  },
  {
   ["id"] = "galeao",
   ["name"] = "Gale\195\163o",
   ["role"] = "Fortaleza flutuante e navio de linha.",
   ["idealMin"] = 75,
   ["maxCrew"] = 100,
   ["cp"] = 10,
   ["toughness"] = 17,
   ["armor"] = 6,
   ["wounds"] = 5,
   ["move"] = 10,
   ["rateMin"] = 3,
   ["rateMax"] = 5,
   ["em"] = 10,
   ["cargo"] = "Boa"
  },
  {
   ["id"] = "nau",
   ["name"] = "Nau",
   ["role"] = "Transporte oce\195\162nico, comboios e longas viagens.",
   ["idealMin"] = 35,
   ["maxCrew"] = 60,
   ["cp"] = 6,
   ["toughness"] = 16,
   ["armor"] = 5,
   ["wounds"] = 4,
   ["move"] = 10,
   ["rateMin"] = 2,
   ["rateMax"] = 3,
   ["em"] = nil,
   ["cargo"] = "Enorme"
  }
 },
 ["upgrades"] = {
  {
   ["id"] = "ampliacao-cdt-1-2",
   ["name"] = "Amplia\195\167\195\163o CdT 1 \226\134\146 2",
   ["category"] = "Artilharia",
   ["em"] = 1,
   ["percent"] = 5,
   ["from"] = 1,
   ["to"] = 2,
   ["effect"] = "CdT +1",
   ["max"] = 1
  },
  {
   ["id"] = "ampliacao-cdt-2-3",
   ["name"] = "Amplia\195\167\195\163o CdT 2 \226\134\146 3",
   ["category"] = "Artilharia",
   ["em"] = 2,
   ["percent"] = 10,
   ["from"] = 2,
   ["to"] = 3,
   ["effect"] = "CdT +1",
   ["max"] = 1
  },
  {
   ["id"] = "ampliacao-cdt-3-4",
   ["name"] = "Amplia\195\167\195\163o CdT 3 \226\134\146 4",
   ["category"] = "Artilharia",
   ["em"] = 3,
   ["percent"] = 15,
   ["from"] = 3,
   ["to"] = 4,
   ["effect"] = "CdT +1",
   ["max"] = 1
  },
  {
   ["id"] = "ampliacao-cdt-4-5",
   ["name"] = "Amplia\195\167\195\163o CdT 4 \226\134\146 5",
   ["category"] = "Artilharia",
   ["em"] = 4,
   ["percent"] = 20,
   ["from"] = 4,
   ["to"] = 5,
   ["effect"] = "CdT +1",
   ["max"] = 1
  },
  {
   ["id"] = "recarga-aprimorada",
   ["name"] = "Recarga Aprimorada",
   ["category"] = "Artilharia",
   ["em"] = 2,
   ["percent"] = 10,
   ["effect"] = "Reduz em 1 as A\195\167\195\181es de Recarga, m\195\173nimo de 1.",
   ["max"] = 1
  },
  {
   ["id"] = "canhoes-frontais",
   ["name"] = "Canh\195\181es Frontais",
   ["category"] = "Artilharia",
   ["em"] = 1,
   ["percent"] = 5,
   ["effect"] = "CdT 1 frontal.",
   ["max"] = 1,
   ["excluded"] = {
    "escuna"
   }
  },
  {
   ["id"] = "canhoes-traseiros",
   ["name"] = "Canh\195\181es Traseiros",
   ["category"] = "Artilharia",
   ["em"] = 1,
   ["percent"] = 5,
   ["effect"] = "CdT 1 traseira.",
   ["max"] = 1,
   ["excluded"] = {
    "escuna"
   }
  },
  {
   ["id"] = "morteiro",
   ["name"] = "Morteiro",
   ["category"] = "Artilharia",
   ["em"] = 2,
   ["percent"] = 10,
   ["effect"] = "Bombardeio de 3d6.",
   ["max"] = 1,
   ["only"] = {
    "galeao"
   },
   ["exclusive"] = "bateria-de-morteiros"
  },
  {
   ["id"] = "bateria-de-morteiros",
   ["name"] = "Bateria de Morteiros",
   ["category"] = "Artilharia",
   ["em"] = 3,
   ["percent"] = 15,
   ["effect"] = "Bombardeio de 4d6+1.",
   ["max"] = 1,
   ["only"] = {
    "galeao"
   },
   ["exclusive"] = "morteiro"
  },
  {
   ["id"] = "casco-reforcado",
   ["name"] = "Casco Refor\195\167ado",
   ["category"] = "Estrutura",
   ["em"] = 2,
   ["percent"] = 10,
   ["effect"] = "+1 Resist\195\170ncia.",
   ["max"] = 1
  },
  {
   ["id"] = "blindagem-adicional",
   ["name"] = "Blindagem Adicional",
   ["category"] = "Estrutura",
   ["em"] = 2,
   ["percent"] = 15,
   ["effect"] = "+1 Armadura e Resist\195\170ncia.",
   ["max"] = 2
  },
  {
   ["id"] = "estrutura-reforcada",
   ["name"] = "Estrutura Refor\195\167ada",
   ["category"] = "Estrutura",
   ["em"] = 4,
   ["percent"] = 25,
   ["effect"] = "+1 Ferimento m\195\161ximo.",
   ["max"] = 1,
   ["only"] = {
    "fragata",
    "galeao"
   }
  },
  {
   ["id"] = "velas-aprimoradas",
   ["name"] = "Velas Aprimoradas",
   ["category"] = "Navega\195\167\195\163o",
   ["em"] = 2,
   ["percent"] = 10,
   ["effect"] = "+5 Deslocamento.",
   ["max"] = 1
  },
  {
   ["id"] = "navegacao-aprimorada",
   ["name"] = "Navega\195\167\195\163o Aprimorada",
   ["category"] = "Navega\195\167\195\163o",
   ["em"] = 2,
   ["percent"] = 10,
   ["effect"] = "+1 em Navegar ao operar a embarca\195\167\195\163o.",
   ["max"] = 1
  },
  {
   ["id"] = "alojamentos-ampliados",
   ["name"] = "Alojamentos Ampliados",
   ["category"] = "Tripula\195\167\195\163o",
   ["em"] = 2,
   ["percent"] = 10,
   ["effect"] = "+1 CP m\195\161ximo e +20% de capacidade de tripulantes.",
   ["max"] = 1
  },
  {
   ["id"] = "instalacoes-de-suporte",
   ["name"] = "Instala\195\167\195\181es de Suporte",
   ["category"] = "Tripula\195\167\195\163o",
   ["em"] = 2,
   ["percent"] = 10,
   ["effect"] = "+2 em Reparar e Curar a bordo.",
   ["max"] = 1
  },
  {
   ["id"] = "equipamentos-de-abordagem",
   ["name"] = "Equipamentos de Abordagem",
   ["category"] = "Abordagem",
   ["em"] = 2,
   ["percent"] = 5,
   ["effect"] = "+2 em manobras de Atracamento.",
   ["max"] = 1
  },
  {
   ["id"] = "arsenal-de-bordo",
   ["name"] = "Arsenal de Bordo",
   ["category"] = "Abordagem",
   ["em"] = 2,
   ["percent"] = 10,
   ["effect"] = "Amplia\195\167\195\181es em Embates eliminam 1d6 tripulantes em vez de 1d4.",
   ["max"] = 1
  },
  {
   ["id"] = "protecoes-de-combate",
   ["name"] = "Prote\195\167\195\181es de Combate",
   ["category"] = "Abordagem",
   ["em"] = 2,
   ["percent"] = 10,
   ["effect"] = "Reduz em 1 as baixas sofridas em Embates, m\195\173nimo de 1.",
   ["max"] = 1
  },
  {
   ["id"] = "porao-ampliado",
   ["name"] = "Por\195\163o Ampliado",
   ["category"] = "Utilidade",
   ["em"] = 2,
   ["percent"] = 10,
   ["effect"] = "+1 categoria de Carga.",
   ["max"] = 1
  },
  {
   ["id"] = "compartimento-especial",
   ["name"] = "Compartimento Especial",
   ["category"] = "Utilidade",
   ["em"] = 1,
   ["percent"] = 5,
   ["effect"] = "Instala um compartimento secreto, luxuoso ou destinado a suprimentos.",
   ["max"] = 999
  }
 },
 ["cannons"] = {
  {
   ["id"] = "canhoes-pequenos",
   ["name"] = "Canh\195\181es Pequenos",
   ["category"] = "Artilharia",
   ["em"] = 0,
   ["percent"] = 2,
   ["damage"] = "3d6+1",
   ["ap"] = 2
  },
  {
   ["id"] = "canhoes-padrao",
   ["name"] = "Canh\195\181es Padr\195\163o",
   ["category"] = "Artilharia",
   ["em"] = 0,
   ["percent"] = 4,
   ["damage"] = "3d6+1",
   ["ap"] = 4
  },
  {
   ["id"] = "canhoes-de-elite",
   ["name"] = "Canh\195\181es de Elite",
   ["category"] = "Artilharia",
   ["em"] = 0,
   ["percent"] = 8,
   ["damage"] = "3d6+1",
   ["ap"] = 5
  }
 },
 ["specialists"] = {
  {
   ["id"] = "timoneiro",
   ["name"] = "Timoneiro",
   ["role"] = "Manobras",
   ["effect"] = "+1 em Navegar para Mudar de Posi\195\167\195\163o.",
   ["cost"] = 1000,
   ["share"] = 5,
   ["max"] = 1
  },
  {
   ["id"] = "navegador",
   ["name"] = "Navegador",
   ["role"] = "Navega\195\167\195\163o",
   ["effect"] = "+2 em Navegar para navega\195\167\195\163o, rotas e viagens.",
   ["cost"] = 1500,
   ["share"] = 5,
   ["max"] = 1
  },
  {
   ["id"] = "mestre-artilheiro",
   ["name"] = "Mestre Artilheiro",
   ["role"] = "Artilharia",
   ["effect"] = "+2 em Atirar com Canh\195\181es e Morteiros.",
   ["cost"] = 3000,
   ["share"] = 10,
   ["max"] = 1
  },
  {
   ["id"] = "cozinheiro",
   ["name"] = "Cozinheiro",
   ["role"] = "Moral",
   ["effect"] = "+1 em testes para recuperar Moral.",
   ["cost"] = 750,
   ["share"] = 1,
   ["max"] = 1
  },
  {
   ["id"] = "capataz",
   ["name"] = "Capataz",
   ["role"] = "Disciplina",
   ["effect"] = "+2 em Intimidar quando utilizado para comandar a tripula\195\167\195\163o.",
   ["cost"] = 1000,
   ["share"] = 10,
   ["max"] = 1
  },
  {
   ["id"] = "olheiro",
   ["name"] = "Olheiro",
   ["role"] = "Vigil\195\162ncia",
   ["effect"] = "+1 em testes para detectar navios, perigos e amea\195\167as.",
   ["cost"] = 800,
   ["share"] = 5,
   ["max"] = 1
  },
  {
   ["id"] = "carpinteiro-naval",
   ["name"] = "Carpinteiro Naval",
   ["role"] = "Reparos",
   ["effect"] = "+2 em Consertar para reparos do navio.",
   ["cost"] = 1500,
   ["share"] = 5,
   ["max"] = 1
  },
  {
   ["id"] = "medico-de-bordo",
   ["name"] = "M\195\169dico de Bordo",
   ["role"] = "Sobreviv\195\170ncia",
   ["effect"] = "Quando a tripula\195\167\195\163o sofrer baixas, reduza em 2 o n\195\186mero de tripulantes perdidos. Ou em 1 durante abordagens.",
   ["cost"] = 2000,
   ["share"] = 10,
   ["max"] = 2
  },
  {
   ["id"] = "contramestre",
   ["name"] = "Contramestre",
   ["role"] = "Comando",
   ["effect"] = "+2 em Persuadir quando utilizado para comandar a tripula\195\167\195\163o.",
   ["cost"] = 1500,
   ["share"] = 5,
   ["max"] = 1
  },
  {
   ["id"] = "intendente",
   ["name"] = "Intendente",
   ["role"] = "Suprimentos",
   ["effect"] = "Reduz em 10% o custo de recursos utilizados para manuten\195\167\195\163o e reparos.",
   ["cost"] = 1000,
   ["share"] = 5,
   ["max"] = 1
  },
  {
   ["id"] = "veterano-de-guerra",
   ["name"] = "Veterano de Guerra",
   ["role"] = "Combate",
   ["effect"] = "Uma vez por combate, quando o navio sofrer um Ferimento, pode impedir completamente a perda de tripulantes causada por esse Ferimento.",
   ["cost"] = 2500,
   ["share"] = 5,
   ["max"] = 1
  },
  {
   ["id"] = "mestre-dos-marinheiros",
   ["name"] = "Mestre dos Marinheiros",
   ["role"] = "Tripula\195\167\195\163o",
   ["effect"] = "Uma vez por viagem, pode impedir que uma situa\195\167\195\163o estressante reduza a Moral em 1.",
   ["cost"] = 2000,
   ["share"] = 10,
   ["max"] = 1
  },
  {
   ["id"] = "mestre-de-abordagem",
   ["name"] = "Mestre de Abordagem",
   ["role"] = "Combate corpo a corpo",
   ["effect"] = "+1 em testes de Abordagem realizados pela tripula\195\167\195\163o.",
   ["cost"] = 1500,
   ["share"] = 5,
   ["max"] = 1
  }
 },
 ["repairs"] = {
  {
   ["id"] = "emergencia",
   ["name"] = "Emerg\195\170ncia",
   ["hours"] = nil,
   ["modifier"] = -2,
   ["price"] = 0,
   ["note"] = "Ignora penalidades temporariamente; n\195\163o recupera ferimentos."
  },
  {
   ["id"] = "porto",
   ["name"] = "Porto",
   ["hours"] = 4,
   ["modifier"] = 0,
   ["price"] = 500,
   ["note"] = "Custo e tempo por ferimento. Registre o resultado manualmente."
  },
  {
   ["id"] = "alto-mar",
   ["name"] = "Alto-mar",
   ["hours"] = 8,
   ["modifier"] = -4,
   ["price"] = 500,
   ["note"] = "Custo e tempo por ferimento. Registre o resultado manualmente."
  }
 },
 ["reviewHash"] = "afd9fbd7608ec0b2f76cd5dd412a1db41842943250fbebf1217fb6c26a83e8d6"
}
provisorios = {
 ["aviso"] = "Nenhum valor daqui \195\169 regra da mesa. S\195\163o provis\195\179rios, at\195\169 o mestre responder. Lista e d\195\186vidas em docs/plano-mesa-pirata.md, item P5.",
 ["N1"] = {
  ["duvida"] = "Valor base de cada modelo",
  ["valor"] = 10000
 },
 ["N2"] = {
  ["duvida"] = "Espa\195\167os de Melhoria da Nau",
  ["valor"] = {
   ["nau"] = 6
  }
 },
 ["N3"] = {
  ["duvida"] = "Pontos de Tripula\195\167\195\163o abaixo do m\195\173nimo ideal",
  ["valor"] = {
   ["zeroAte"] = 0,
   ["fracao"] = 0.5
  }
 },
 ["N4"] = {
  ["duvida"] = "M\195\161ximo de tripulantes, j\195\161 no cat\195\161logo",
  ["valor"] = {
   ["brig"] = 25,
   ["fragata"] = 50
  }
 },
 ["N5"] = {
  ["duvida"] = "Especialistas repetidos, j\195\161 no cat\195\161logo",
  ["valor"] = {
   ["porFuncao"] = 1,
   ["medico-de-bordo"] = 2
  }
 },
 ["N6"] = {
  ["duvida"] = "Ordem das categorias de Carga",
  ["valor"] = {
   "Muito baixa",
   "Baixa",
   "M\195\169dia",
   "Boa",
   "Grande",
   "Enorme"
  }
 },
 ["N7"] = {
  ["duvida"] = "Navio capturado vira segundo navio",
  ["valor"] = false
 },
 ["N8"] = {
  ["duvida"] = "Cad\195\170ncia dos canh\195\181es frontais e traseiros",
  ["valor"] = 1
 }
}
