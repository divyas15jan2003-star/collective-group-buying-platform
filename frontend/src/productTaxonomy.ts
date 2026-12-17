export type ProductTaxonomy = { category: string; types: Record<string, string[]> };

// Curated launch taxonomy. Admins can expand the catalogue as the marketplace grows.
export const PRODUCT_TAXONOMY: ProductTaxonomy[] = [
  { category: 'Electronics', types: {
    Smartphones: ['Apple','Samsung','OnePlus','Xiaomi','Redmi','Google','Motorola','Vivo','Oppo','Realme','Nothing','iQOO','Poco'],
    Laptops: ['Apple','Dell','HP','Lenovo','ASUS','Acer','MSI','Microsoft','Samsung','LG'],
    Tablets: ['Apple','Samsung','Lenovo','Xiaomi','OnePlus','Realme','Microsoft'],
    Televisions: ['Samsung','LG','Sony','TCL','Hisense','Xiaomi','OnePlus','Panasonic','Vu','Acer'],
    Smartwatches: ['Apple','Samsung','Google','OnePlus','Noise','boAt','Garmin','Fitbit','Amazfit','Fossil'],
    Cameras: ['Canon','Nikon','Sony','Fujifilm','Panasonic','GoPro','DJI'],
    Headphones: ['Sony','Bose','JBL','Sennheiser','boAt','Noise','Apple','Samsung','OnePlus'],
    'Gaming Consoles': ['Sony','Microsoft','Nintendo'],
    'Computer Accessories': ['Logitech','HP','Dell','Lenovo','ASUS','Razer','Corsair','TP-Link'],
  }},
  { category: 'Automobiles', types: {
    Cars: ['Maruti Suzuki','Hyundai','Tata Motors','Mahindra','Kia','Toyota','Honda','Skoda','Volkswagen','MG','Renault','Nissan','Citroën','Jeep','BYD','BMW','Mercedes-Benz','Audi','Volvo'],
    Motorcycles: ['Hero','Honda','Bajaj','TVS','Royal Enfield','Yamaha','KTM','Suzuki','Kawasaki','Jawa','Triumph','Harley-Davidson'],
    Scooters: ['Honda','TVS','Suzuki','Yamaha','Hero','Ather','Ola Electric','Bajaj'],
    'Electric Two-Wheelers': ['Ather','Ola Electric','TVS','Bajaj','Hero Vida','River','Simple Energy'],
    'Electric Cars': ['Tata Motors','MG','Mahindra','BYD','Hyundai','Kia','Citroën'],
    'Commercial Vehicles': ['Tata Motors','Ashok Leyland','Mahindra','Eicher','BharatBenz','Force Motors'],
    'Auto Parts & Accessories': ['Bosch','Motherson','Uno Minda','Exide','Amaron','CEAT','MRF','Apollo Tyres'],
  }},
  { category: 'Home & Living', types: {
    Refrigerators: ['LG','Samsung','Whirlpool','Godrej','Haier','Panasonic','Bosch'],
    'Washing Machines': ['LG','Samsung','Whirlpool','IFB','Bosch','Godrej','Haier'],
    'Air Conditioners': ['Daikin','LG','Samsung','Voltas','Blue Star','Carrier','Hitachi','Panasonic','Godrej'],
    Furniture: ['IKEA','Godrej Interio','Nilkamal','Wakefit','Urban Ladder','Pepperfry','Durian','Home Centre'],
    Mattresses: ['Wakefit','Sleepwell','Duroflex','Kurlon','SleepyCat','The Sleep Company'],
    'Kitchen Appliances': ['Prestige','Hawkins','Philips','Bajaj','Butterfly','Pigeon','Wonderchef','Morphy Richards'],
    'Water Purifiers': ['Kent','Aquaguard','Pureit','Livpure','AO Smith','Blue Star'],
    'Home Improvement': ['Asian Paints','Berger','Havells','Anchor','Crompton','Jaquar','Hindware'],
  }},
  { category: 'Fashion & Lifestyle', types: {
    Footwear: ['Nike','Adidas','Puma','Reebok','Bata','Campus','Skechers','Asics'],
    'Watches & Accessories': ['Titan','Casio','Fastrack','Fossil','Timex','Seiko','Citizen'],
    'Bags & Luggage': ['Safari','American Tourister','Samsonite','Skybags','Wildcraft','VIP'],
    Apparel: ['Levi’s','Allen Solly','Van Heusen','Puma','Adidas','Nike','W','Biba'],
  }},
  { category: 'Sports & Fitness', types: {
    'Fitness Equipment': ['Decathlon','Cultsport','PowerMax','Fitkit','Lifelong'],
    Bicycles: ['Hero','Firefox','Hercules','Trek','Giant','Decathlon'],
    'Sports Equipment': ['Decathlon','Yonex','Cosco','Nivia','SG','SS'],
  }},
  { category: 'Office & Technology', types: {
    Printers: ['HP','Canon','Epson','Brother','Pantum'],
    'Office Furniture': ['Godrej Interio','Featherlite','IKEA','Nilkamal','Durian'],
    'Networking Equipment': ['TP-Link','D-Link','Cisco','Netgear','Ubiquiti'],
  }},
  { category: 'Building & Construction', types: {
    Cement: ['UltraTech','ACC','Ambuja','Dalmia','Shree Cement','JSW Cement'],
    Steel: ['Tata Steel','JSW Steel','SAIL','Jindal Steel','AM/NS India'],
    'Tiles & Sanitaryware': ['Kajaria','Somany','Johnson','Cera','Jaquar','Hindware'],
    'Electrical Materials': ['Havells','Polycab','Finolex','KEI','RR Kabel','Anchor'],
  }},
  { category: 'Agriculture & Garden', types: {
    Tractors: ['Mahindra','Swaraj','John Deere','New Holland','TAFE','Escorts Kubota','Sonalika'],
    'Farm Equipment': ['Mahindra','Shaktiman','Fieldking','VST Tillers','Kubota'],
    'Garden Equipment': ['Kisankraft','Stihl','Husqvarna','Honda'],
  }},
  { category: 'Others', types: {
    'Books & Stationery': ['Classmate','Navneet','Camlin','Reynolds','Parker'],
    'Baby & Kids Products': ['Fisher-Price','Lego','Chicco','Pigeon','Mee Mee'],
    'Musical Instruments': ['Yamaha','Casio','Roland','Fender','Gibson'],
    'Medical & Wellness Equipment': ['Dr. Morepen','Omron','Beurer','Accu-Chek','BPL'],
  }},
];
