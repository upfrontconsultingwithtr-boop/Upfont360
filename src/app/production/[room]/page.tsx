import { notFound } from 'next/navigation'
import ProductionRoom from '@/components/ProductionRoom'
import ProductionHub from '@/components/ProductionHub'
import { PRODUCTION_ROOMS, isProductionRoom } from '@/lib/production-rooms'
import { EXTRA_PRODUCTION_ROOMS, isExtraProductionRoom } from '@/lib/production-hub'

export const dynamicParams = false
export function generateStaticParams() {
 return [...PRODUCTION_ROOMS.map(({id})=>id), ...EXTRA_PRODUCTION_ROOMS].map(room=>({room}))
}

export default function RoomPage({params}:{params:{room:string}}){
 if(isProductionRoom(params.room)) return <ProductionRoom room={params.room}/>
 if(isExtraProductionRoom(params.room)) return <ProductionHub page={params.room}/>
 notFound()
}
