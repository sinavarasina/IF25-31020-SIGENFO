import { COLS } from './board'
import { WINDOWS } from './features'

export type WindowScan = {
  ownThreats: Set<number>
  oppThreats: Set<number>
  own3: number
  own2: number
  opp3: number
  opp2: number
  ownP2: number
  oppP2: number
  ownPar: number
  oppPar: number
}

export function scanWindows(
  after: number[],
  playable: Set<number>,
  ownFavParity: number,
): WindowScan {
  const ownThreats = new Set<number>()
  const oppThreats = new Set<number>()
  let own3 = 0
  let own2 = 0
  let opp3 = 0
  let opp2 = 0
  let ownP2 = 0
  let oppP2 = 0
  let ownPar = 0
  let oppPar = 0
  for (const window of WINDOWS) {
    let own = 0
    let opp = 0
    let e0 = -1
    let e1 = -1
    for (const idx of window) {
      const cell = after[idx]
      if (cell === 1) own += 1
      else if (cell === -1) opp += 1
      else if (e0 === -1) e0 = idx
      else e1 = idx
    }
    if (opp === 0) {
      if (own === 3) {
        own3 += 1
        ownThreats.add(e0)
        if (Math.floor(e0 / COLS) % 2 === ownFavParity) ownPar += 1
      } else if (own === 2) {
        own2 += 1
        if (playable.has(e0) && playable.has(e1)) ownP2 += 1
      }
    } else if (own === 0) {
      if (opp === 3) {
        opp3 += 1
        oppThreats.add(e0)
        if (Math.floor(e0 / COLS) % 2 !== ownFavParity) oppPar += 1
      } else if (opp === 2) {
        opp2 += 1
        if (playable.has(e0) && playable.has(e1)) oppP2 += 1
      }
    }
  }
  return {
    ownThreats,
    oppThreats,
    own3,
    own2,
    opp3,
    opp2,
    ownP2,
    oppP2,
    ownPar,
    oppPar,
  }
}
