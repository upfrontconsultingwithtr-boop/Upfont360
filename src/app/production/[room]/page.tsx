import { notFound } from 'next/navigation'
import ProductionRoom from '@/components/ProductionRoom'
import { PRODUCTION_ROOMS, isProductionRoom } from '@/lib/production-rooms'

export const dynamicParams = false
export function generateStaticParams() { return PRODUCTION_ROOMS.map(({id})=>({room:id})) }

export default function RoomPage({params}:{params:{room:string}}){
 if(!isProductionRoom(params.room)) notFound()
 return <ProductionRoom room={params.room}/>
}
