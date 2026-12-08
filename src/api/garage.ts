import { apiFetch } from "./client";

export type GarageOrder={id:number;code:string;stage:number;stages:string[];delivered:boolean;origin:string;destination:string;total_rub:number|null;paid_rub:number|null;next_payment_rub:number|null;next_due_at:string|null;updated_at:string};
export type GarageVehicle={id:number;owner_user_id:number;brand:string;model:string;year:number;mileage_km:number;vin:string;photo_url:string|null;purchase_claimed:boolean;purchase_verified:boolean;purchase_date:string|null;order:GarageOrder|null;created_at:string};
export type GarageEvent={id:number;kind:string;title:string;body:string;mileage_km:number|null;happened_at:string;created_at:string};
export type ServiceKind="parts"|"maintenance"|"upgrade"|"trip"|"support"|"purchase_verification";
export type GarageService={id:number;vehicle_id:number;chat_id:number;kind:ServiceKind;description:string;status:string;priority:boolean;created_at:string};
export type GarageFile={id:string;name:string;url:string;content_type:string};
export type GarageDetails={vehicle:GarageVehicle;customer:{id:number;full_name:string;email:string;phone:string|null;registered_at:string;avatar_url:string|null};events:GarageEvent[];services:GarageService[];files:GarageFile[]};
export type GarageData={avatar_url:string|null;vehicles:GarageVehicle[]};
export type NewVehicle={brand:string;model:string;year:number;mileage_km:number;vin:string;purchase_claimed:boolean};

export function photoForm(uri:string){
  const form=new FormData();
  form.append("file",{uri,name:"photo.jpg",type:"image/jpeg"} as unknown as Blob);
  return form;
}

export const garageApi={
  get:()=>apiFetch<GarageData>("/garage"),
  details:(id:number)=>apiFetch<GarageDetails>(`/garage/vehicles/${id}`),
  create:(body:NewVehicle)=>apiFetch<GarageVehicle>("/garage/vehicles",{body}),
  mileage:(id:number,mileage_km:number)=>apiFetch<GarageVehicle>(`/garage/vehicles/${id}`,{method:"PATCH",body:{mileage_km}}),
  photo:(id:number,uri:string)=>apiFetch<GarageVehicle>(`/garage/vehicles/${id}/photo`,{formData:photoForm(uri)}),
  avatar:(uri:string)=>apiFetch<{avatar_url:string}>("/garage/profile/avatar",{formData:photoForm(uri)}),
  event:(id:number,body:{kind:"maintenance"|"note"|"trip";title:string;body:string;mileage_km?:number;happened_at:string})=>apiFetch<GarageEvent>(`/garage/vehicles/${id}/events`,{body}),
  document:(id:number,formData:FormData)=>apiFetch<{id:string;url:string}>(`/garage/vehicles/${id}/files`,{formData}),
  service:(body:{vehicle_id:number;kind:ServiceKind;description:string;idempotency_key:string})=>apiFetch<GarageService>("/garage/services",{body}),
  staff:()=>apiFetch<{vehicles:(GarageVehicle&{user_id:number;customer_name:string})[];services:GarageService[]}>("/staff/garage"),
  staffVehicle:(id:number,body:Record<string,unknown>)=>apiFetch<GarageVehicle>(`/staff/garage/vehicles/${id}`,{method:"PATCH",body}),
  staffService:(id:number,status:string)=>apiFetch<GarageService>(`/staff/garage/services/${id}`,{method:"PATCH",body:{status}}),
};
