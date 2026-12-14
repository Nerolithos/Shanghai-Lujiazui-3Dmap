import {createBusTemplates} from './bus-models.js'
import {createTaxiTemplates} from './taxi-models.js'
import {createCarTemplates} from './car-models.js'

export function createFleetTemplates(){
  return [...createBusTemplates(),...createTaxiTemplates(),...createCarTemplates()]
}
