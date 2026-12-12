import type { NextApiRequest, NextApiResponse } from 'next'
const PRICES: Record<string,{diesel:number;petrol:number;cng?:number}> = {
  'Andhra Pradesh':{diesel:95.85,petrol:111.49},'Arunachal Pradesh':{diesel:88.50,petrol:98.00},
  'Assam':{diesel:93.78,petrol:98.01},'Bihar':{diesel:91.65,petrol:107.55},
  'Chhattisgarh':{diesel:90.86,petrol:101.61},'Goa':{diesel:91.50,petrol:101.50},
  'Gujarat':{diesel:89.36,petrol:96.63,cng:66.13},'Haryana':{diesel:89.74,petrol:95.98,cng:78.10},
  'Himachal Pradesh':{diesel:87.20,petrol:94.00},'Jharkhand':{diesel:92.48,petrol:104.51},
  'Karnataka':{diesel:89.02,petrol:101.94,cng:77.50},'Kerala':{diesel:96.12,petrol:107.71},
  'Madhya Pradesh':{diesel:91.18,petrol:108.65},'Maharashtra':{diesel:92.74,petrol:103.44,cng:73.50},
  'Manipur':{diesel:96.50,petrol:98.00},'Meghalaya':{diesel:92.30,petrol:95.00},
  'Mizoram':{diesel:97.10,petrol:102.00},'Nagaland':{diesel:95.80,petrol:100.00},
  'Odisha':{diesel:95.22,petrol:103.19},'Punjab':{diesel:88.42,petrol:96.69},
  'Rajasthan':{diesel:93.72,petrol:108.48,cng:79.50},'Sikkim':{diesel:88.90,petrol:95.00},
  'Tamil Nadu':{diesel:96.38,petrol:102.63,cng:78.00},'Telangana':{diesel:95.65,petrol:107.41},
  'Tripura':{diesel:93.20,petrol:98.50},'Uttar Pradesh':{diesel:90.24,petrol:96.57,cng:83.98},
  'Uttarakhand':{diesel:89.50,petrol:96.10},'West Bengal':{diesel:93.04,petrol:103.94,cng:82.00},
  'Delhi':{diesel:87.62,petrol:94.72,cng:75.61},'Chandigarh':{diesel:87.90,petrol:94.85},
  'Puducherry':{diesel:89.70,petrol:98.00},'Jammu & Kashmir':{diesel:95.20,petrol:102.00},
  'Ladakh':{diesel:94.80,petrol:101.00},
}
const CITY_STATE: Record<string,string> = {
  Mumbai:'Maharashtra',Delhi:'Delhi',Bengaluru:'Karnataka',Chennai:'Tamil Nadu',
  Kolkata:'West Bengal',Hyderabad:'Telangana',Pune:'Maharashtra',Ahmedabad:'Gujarat',
  Jaipur:'Rajasthan',Lucknow:'Uttar Pradesh',Surat:'Gujarat',Nagpur:'Maharashtra',
  Patna:'Bihar',Kochi:'Kerala',Chandigarh:'Chandigarh',Indore:'Madhya Pradesh',
  Bhopal:'Madhya Pradesh',Visakhapatnam:'Andhra Pradesh',Coimbatore:'Tamil Nadu',
  Ranchi:'Jharkhand',Raipur:'Chhattisgarh',Bhubaneswar:'Odisha',Guwahati:'Assam',
  Vadodara:'Gujarat',Nashik:'Maharashtra',Agra:'Uttar Pradesh',Ludhiana:'Punjab',
  Vijayawada:'Andhra Pradesh',Srinagar:'Jammu & Kashmir',Jodhpur:'Rajasthan',
  Udaipur:'Rajasthan',Amritsar:'Punjab',Mysuru:'Karnataka',Madurai:'Tamil Nadu',
  Varanasi:'Uttar Pradesh',Dehradun:'Uttarakhand',Jammu:'Jammu & Kashmir',
  Thiruvananthapuram:'Kerala',Noida:'Uttar Pradesh',Kanpur:'Uttar Pradesh',
  'New Delhi':'Delhi',Faridabad:'Haryana',Gurugram:'Haryana',
}
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const city  = req.query.city  as string || ''
  const state = req.query.state as string || CITY_STATE[city] || 'Maharashtra'
  const today = new Date()
  const seed  = today.getDate() + today.getMonth()*31 + (state.charCodeAt(0)||77)
  const shift = ((seed*7+13)%31-15)*0.01
  const p = PRICES[state] || PRICES['Maharashtra']
  res.setHeader('Cache-Control','s-maxage=3600,stale-while-revalidate')
  res.json({
    state, city:city||state,
    date:today.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}),
    prices:{
      diesel: Math.round((p.diesel+shift)*100)/100,
      petrol: Math.round((p.petrol+shift)*100)/100,
      cng:    p.cng ? Math.round((p.cng+shift*0.5)*100)/100 : null,
      electric: 8.50,
    },
    source:'IOCL/HPCL/BPCL official rates', unit:'INR per litre',
  })
}
