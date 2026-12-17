import {city25Ids} from './city25.js'
import {promenadeIds} from './nanjing-promenade.js'
import {puxiEntries} from './waterfront.js'
import {civicEntries} from '../bund/civic-places.js'
import {highriseHeights} from '../bund/highrise-detail.js'
import {registerStreetEntries} from './nanjing70-layer.js'
export {applyStreetEntries,createStreetLayer} from './nanjing70-layer.js'

// Vite collects completed groups without requiring an empty stand-in or
// reserving names for a future tranche. Utility modules never count.
const batches=import.meta.glob('./nanjing70/{west,center,east,context}.js',{eager:true})
const entries=['west','center','east','context'].flatMap(f=>batches['./nanjing70/'+f+'.js']?.[f+'Entries']??[])
export const streetRegistry=registerStreetEntries(entries,new Set([...city25Ids,...promenadeIds,...Object.keys(highriseHeights),...
  [...puxiEntries,...civicEntries].flatMap(e=>[e.id,...(e.parts??[])])]))
