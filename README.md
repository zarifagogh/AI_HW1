Kodu run etmek ucun:
1.in case komuterinizde nodejs yuklu deyilse:(chatgptden goturdum bu telimati)
Node.js Windows-da necə qurulur

Rəsmi saytına daxil ol:
https://nodejs.org

Uyğun versiyanı yüklə:

LTS (Long Term Support) versiyasını seç.

Windows üçün .msi faylını yüklə.

Quraşdırmanı başlat:

Yüklədiyin .msi faylını aç.

Addım-addım “Next” düyməsini klikləyərək standart quraşdırmanı tamamla.

“Add to PATH” seçimini işarələ ki, terminaldan node və npm əmrini işlədə biləsən.

Quraşdırmanı yoxla:
Command Prompt aç.

Yaz:
node -v
npm -v

Əgər hər ikisi versiya göstərirsə, Node.js uğurla qurulub.



2. Her sey hazirdir indi esas kodumuzu run ede bilerik
terminal:
node astar.js astar_small.txt
or
node astar.js astar_medium.txt


QUESTIONS AND ANSWERS FOR SMALL GRAPH
1. Optimality
o Do all three modes return the same cost?
---Yes, all three modes return the same cost 14.
Because herusistics are addmissible and consistend and UCS always find optimal way
o They must if heuristics are admissible & consistent.
o If costs differ, explain why (likely inadmissible heuristic for your edge weights).

2. Efficiency
o Compare Expanded and Runtime.
UCS---5---0.000372-----explores more nodes bcs it didnt use a heuristics
A* EUC----4----0.000260---- faster than UCS
A* MANN----4------0.000032------ fastest one

o Expect (when weights reflect grid distances and both heuristics are admissible):
UCS (h=0) ≥ Euclidean ≥ Manhattan in expansions/runtime, because Manhattan ≥
Euclidean pointwise.

3. Heuristic validity: For your graphs, does every edge weight satisfy:
o w(u,v) ≥ Euclidean(u,v) for Euclidean to be admissible, and
o w(u,v) ≥ Manhattan(u,v) for Manhattan to be admissible?

--- YES MY OUTPUT SHOWS THAT 

NOW FOR MEDIUM ONE
1.same answer as small one but optimal cost is 10
2.UCS-36-0.000462
  Eucladean-36-0.000292
  Manhattan-36-0.000115--fastest one
3.Yes
  

  