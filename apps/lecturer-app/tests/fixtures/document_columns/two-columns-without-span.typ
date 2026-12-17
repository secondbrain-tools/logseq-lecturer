#import "resources/native.typ": pub-surface as native-surface,pub-table-data as native-table-data,pub-flow,pub-independent-cells,pub-code
#let lecturer-theme=json("resources/theme.json")
#let pub-theme=(:)
#let pub-surface(..args)=native-surface(..args,theme:pub-theme)
#let pub-table-data(..args)=native-table-data(..args,theme:pub-theme)
#set document(title:"Native title",author:"",keywords:("",))
#set page(paper:"a4",margin:18mm,numbering:"1")
#set text(font:"DejaVu Sans",size:10pt,lang:"en")
#set page(columns:2)
#place(top,float:true,scope:"parent")[#block(width:100%,breakable:false)[#pad(x:36pt)[#align(center)[
#text(size:20pt)[#text("Native title")]#parbreak()
#text(size:11pt)[#text("2026-11-05")]#parbreak()
]]]#v(5%)
]
#metadata("0f00a82a-7d80-5078-a9f3-e1d06bcb74c8") <occ-3751c73ec096b443cd640e8b9090a07f5be04a0b1becbe61c7f27bd0b3782d1d>
#pub-flow(([#metadata("6ef5647f-18e9-5080-aeaa-da5726eb523e") <occ-6c529431a64ecc9333995f5b3457aca02e2be1eeaa2b8541f403b3fe0a6c595b>
#pub-surface(view:"plain",tone:"neutral")[#text("COL-A First document column.")]
],[#colbreak(weak:true)
#metadata("2d0c5d6f-d5f4-559e-aee9-6b43acd6aff7") <occ-e8b2d289631b7394a598e05737c7246436a2e7f9e3ad64bb66420fec05ee59db>
#pub-surface(view:"plain",tone:"neutral")[#text("COL-B Second document column.")]
],[#metadata("8ae21797-3ba9-507c-8491-3b57c7db6180") <occ-fc5713328deb5508f3ca1d056de3a48bbd956f36c3e3853be1b3d28edd81fb05>
#pub-surface(view:"card",tone:"neutral")[#block(sticky:true,width:100%)[#text("Card")]#pub-flow(([#metadata("79242ebe-4075-5aad-b37b-46b8db6df5c6") <occ-f35f0f7b7f7554aefae5d318c988455d3efe5fdfba377bdf26d1eadbbbf03c4d>
#pub-surface(view:"plain",tone:"neutral")[#text("INSIDE")]
],),gap:8pt,bullets:false)
]
],[#pagebreak(weak:true)
#metadata("ce9426ac-ecae-5350-907f-40e2a97c9786") <occ-ca04065e46cf713fbf606f6896b409b27cae274dc2e3a8725139a6ca573f1f4a>
#pub-surface(view:"plain",tone:"neutral")[#text("PAGE-C New page content.")]
],),gap:8pt,bullets:false)
