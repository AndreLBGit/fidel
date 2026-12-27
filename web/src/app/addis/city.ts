import { corners, local } from './city-plan'
import { residence, roadsideShop, tower } from './city-buildings'
import { horizon, tree } from './city-gardens'
import { buildHeritage, trinity } from './city-heritage'
import { landmarks } from './city-landmarks'
import { buildings, trees, towers } from './city-layout'
import { City, type Site } from './city-mesh'
import { layStreets } from './city-streets'
import { parkland } from './city-parks'

function roundHall(site: Site, x: number, z: number, radius: number, height: number, tint: number) {
  const s = site.at(x, z)
  s.block(0, 0, radius * 1.75, radius * 1.75)
  for (let i = 0; i < 16; i++) {
    const side = s.at(0, 0, i / 4)
    const width = .398 * radius
    side.front(0, 0, radius, width, height, tint, 'glass')
    side.box(width / 2, 0, radius, .18, height, .25, 0xf0dba7)
    side.front(0, height - .4, radius + .15, width + .1, .8, 0xffebc2)
    side.face([[-width / 2, height, radius], [width / 2, height, radius], [0, height + radius * .4, 0]], 0xc2d8d6)
  }
  s.pool(0, 0, radius * 1.22, radius * 1.22, .36)
}

function publicBuildings(city: City) {
  for (const { x, z, w, d, kind } of towers) {
    const s = city.site(x, z)
    switch (kind) {
      case 'bank':
        s.solid(0, 0, w, d, 74, 0x5a8fa0)
        for (let i = 0; i < 4; i++) {
          const width = i % 2 ? d : w
          const wall = s.at(0, 0, i).at(0, (i % 2 ? w : d) / 2)
          for (let j = 0; j < 6; j++) wall.front(0, 12 * j, .12, width, 11.93, 0xc2f0fe, 'glass')
          for (const dir of [-1, 1]) {
            wall.box(dir * (width / 2 - 1.2), 0, .27, .96, 80.5, .97, 0xddd1af)
            wall.box(dir * (width / 2 - 2.1), 52, .55, .15, 27.9, .17, 0xffde89, .9, 'light')
          }
          wall.front(0, 79, .2, width, 1.4, 0xffe3a2)
        }
        s.box(0, 74, 0, 2, 11, 2, 0x6b7480)
        break
      case 'union':
        tower(s.at(-7, -4), 11, 22, 48)
        roundHall(s, 4, 8, 10, 9, 0x8fc8cc)
        break
      case 'science':
        roundHall(s, 0, 0, 12, 6, 0xb5edff)
        s.crown(0, 9, 0, 6, 5, 6, 0xf6e9ce, 18)
        break
      case 'trinity':
        trinity(s.at(0, 0, -1))
        break
      case 'airport': {
        const concourse = s.at(0, 0, 2)
        concourse.solid(0, 0, w, d, 12, 0x718f9d)
        for (let i = -4; i <= 4; i++) {
          const bay = concourse.at(i * 9.6, 0)
          bay.front(0, 0, 10.1, 9.55, 12, 0xc8ffff, 'glass')
          bay.box(0, 12, 0, 9.62, 1, 26, 0xe4e6cd)
          bay.solid(0, 12, .51, .51, 12, 0xdadfc6)
          bay.box(0, 12.1, 0, .39, 2, 17, 0x648591)
        }
        concourse.front(0, 8.42, 12.52, 21.64, 4.09, 0xffffff, 'airport')
        const control = s.at(-31, 0)
        control.box(0, 12, 0, 4.5, 18, 4.5, 0xd3c5a3)
        control.box(0, 30, 0, 8, 4, 8, 0x295c6d)
        control.box(0, 34, 0, 9, .4, 9, 0xf5ffeb)
        control.box(0, 34, 0, .21, 6, .21, 0x61695f)
        break
      }
      case 'stadium':
        s.floor(0, 0, w, d, -.02, 0x77a65c)
        for (const side of [s, s.at(0, 0, 2)]) {
          side.solid(0, d / 2 - 1.5, w, 3, 4, 0xc19361)
          for (let step = 0; step < 3; step++) side.box(0, 4 + step * .5, d / 2 - 2.5 + step, w, .5, 1, 0xefcd80)
          side.front(0, 1.48, d / 2 + .04, 7.42, 1.96, 0xffffff, 'stadium')
          side.box(-10, 4, 4, .22, 14, .22, 0x405460)
          side.box(-10, 18, 4, 3, 1.5, .32, 0xffecc5, .9, 'light')
        }
        break
    }
  }
}

export function makeCity(evening = false, wet = false) {
  const city = new City(evening, wet)
  layStreets(city)
  landmarks(city)
  publicBuildings(city)
  buildHeritage(city)
  for (const lot of buildings) {
    const s = city.facing(lot)
    const { w, d, seed } = lot
    const modern = (lot.x > 20 && lot.z > 50) || (lot.x > -165 && lot.z > -75 && lot.z < 65)
    if (lot.kind === 'shop') {
      const { x, z } = local(corners.edna, lot)
      const florist = x > 16 && x < 24 && z > 30 && z < 40
      roadsideShop(s, w, d, modern && seed % 3 !== 0, florist ? 'flowers' : undefined)
    } else if (lot.kind === 'tower') {
      tower(s, w, d, 16 + seed % 22)
    } else residence(s, lot)
  }
  for (const plant of trees) {
    const s = city.facing(plant)
    if (plant.detail) tree(s, plant.kind)
    else {
      s.solid(0, 0, .29, .29, 3.8, 0x694630)
      s.crown(0, 4.5, 0, 2.08, 2.25, 2.08, plant.kind === 'jacaranda' ? 0xb483d9 : 0x538946)
      s.crown(.75, 5, .35, 1.8, 1.8, 1.9, plant.kind === 'jacaranda' ? 0xd29bea : 0x7aa851)
    }
  }
  parkland(city)
  horizon(city)
  return city.build()
}
