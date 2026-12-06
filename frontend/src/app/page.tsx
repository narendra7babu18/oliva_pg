"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BedDouble, Building2, MapPin, Phone, ShieldCheck, Sparkles, Wifi } from "lucide-react";

const features = [
  { icon: BedDouble, title: "Comfortable Rooms", text: "Premium 1, 2 & 3 sharing spaces." },
  { icon: Wifi, title: "All Essentials", text: "Wi-Fi, housekeeping and maintenance." },
  { icon: ShieldCheck, title: "Safe & Secure", text: "CCTV coverage and management support." },
  { icon: Building2, title: "Managed Accommodation", text: "Comfortable PG living with management support." },
];

const monthlyPrices = [
  { sharing: "1 Sharing", nonAc: "₹24,000", ac: "₹25,000" },
  { sharing: "2 Sharing", nonAc: "₹15,000", ac: "₹16,000" },
  { sharing: "3 Sharing", nonAc: "₹11,500", ac: "₹12,500" },
];

const dailyPrices = [
  { duration: "1 day", price: "₹500" },
  { duration: "2 days", price: "₹1,000" },
  { duration: "3 days", price: "₹1,500" },
  { duration: "7 days", price: "₹3,500" },
];

const galleryPhotos = [
  { src: "/images/oliva-pg/building/exterior.png", alt: "Oliva Mens & Colive building exterior", title: "Oliva PG exterior", contain: true },
  { src: "/images/oliva-pg/bedrooms/single-room.png", alt: "Single room at Oliva Mens & Colive", title: "Single room" },
  { src: "/images/oliva-pg/bedrooms/twin-sharing-room.png", alt: "Twin-sharing room at Oliva Mens & Colive", title: "Twin-sharing room" },
  { src: "/images/oliva-pg/bedrooms/premium-room.png", alt: "Premium room at Oliva Mens & Colive", title: "Premium room" },
];

const facilities = [
  "Wi-Fi",
  "CCTV",
  "Housekeeping",
  "Washing machine and self-service laundry",
  "No additional laundry charge",
  "Hot water",
  "Power backup",
  "24/7 lift",
  "Parking",
  "AC in AC rooms",
  "RO drinking water",
  "Free balcony and terrace access",
  "Clothes-drying area",
];

const residentServices = [
  "Room allocation requests and availability",
  "Room details and resident profile",
  "Rent and payment history",
  "Complaints and maintenance requests",
  "Cleaning, water, electricity, Wi-Fi, AC and lift support",
  "Call supervisor, notices and help",
  "Food, housekeeping, notices and help",
];

export default function Home() {
  const [slide, setSlide] = useState(0);

  return (
    <main className="min-h-screen bg-[#f7f8f4] text-[#17231d]">
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-white/15 bg-[#173d31]/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-2 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/oliva-logo-v3.png" alt="Oliva Mens and Colive" width={180} height={120} priority className="h-[72px] w-[108px] rounded-lg bg-black object-contain md:h-24 md:w-36" />
          </Link>
          <div className="hidden items-center gap-5 text-sm lg:flex">
            <a href="#about" className="hover:text-[#d9bd75]">About</a>
            <a href="#facilities" className="hover:text-[#d9bd75]">Facilities</a>
            <a href="#rooms" className="hover:text-[#d9bd75]">Prices</a>
            <a href="#food" className="hover:text-[#d9bd75]">Food</a>
            <a href="#gallery" className="hover:text-[#d9bd75]">Gallery</a>
            <a href="#booking" className="hover:text-[#d9bd75]">Booking &amp; Payment</a>
            <a href="#resident-services" className="hover:text-[#d9bd75]">Resident Service</a>
            <a href="#contact" className="hover:text-[#d9bd75]">Contact</a>
          </div>
          <Link href="/dashboard" className="rounded-full bg-[#d9bd75] px-5 py-2.5 text-sm font-bold text-[#173d31]">Resident Login</Link>
        </div>
      </nav>
      <section className="relative flex min-h-[680px] items-center overflow-hidden bg-[#173d31] pt-24 md:pt-28">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div className="pg-photo-drift pg-photo-scroll absolute -left-[8%] top-[-12%] h-[70vh] w-[50vw] -rotate-6 overflow-hidden rounded-[2rem] opacity-35 shadow-2xl">
            <Image src="/images/oliva-pg/building/exterior.png" alt="" fill loading="eager" sizes="50vw" className="object-cover"/>
          </div>
          <div className="pg-photo-drift pg-photo-scroll absolute -right-[8%] top-[4%] h-[62vh] w-[42vw] rotate-6 overflow-hidden rounded-[2rem] opacity-30 shadow-2xl">
            <Image src="/images/oliva-pg/bedrooms/premium-room.png" alt="" fill sizes="42vw" className="object-cover"/>
          </div>
          <div className="pg-photo-drift pg-photo-scroll absolute -bottom-[38%] left-[24%] h-[70vh] w-[46vw] rotate-3 overflow-hidden rounded-[2rem] opacity-30 shadow-2xl">
            <Image src="/images/oliva-pg/reception/lounge.png" alt="" fill sizes="46vw" className="object-cover"/>
          </div>
          <div className="absolute inset-0 bg-[#173d31]/55"/>
          <div className="absolute inset-0 bg-gradient-to-r from-[#173d31]/25 via-[#173d31]/20 to-[#0d241d]/40"/>
        </div>
        <div aria-hidden="true" className="absolute right-0 top-24 z-0 h-72 w-72 rounded-full bg-[#d9bd75]/10 blur-3xl" />
        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-[1.15fr_.85fr] lg:px-8 lg:py-20">
          <div className="relative order-2 md:order-1">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[28px] border border-white/15 bg-white/10 shadow-2xl">
              {galleryPhotos.map((photo, index) => (
                <div key={photo.src} className={`absolute inset-0 transition duration-700 ${index === slide ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"}`}>
                  <Image src={photo.src} alt={photo.alt} fill loading={index === slide ? "eager" : "lazy"} sizes="(max-width: 768px) 100vw, 55vw" className={photo.contain ? "object-contain p-3" : "object-cover"} />
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-center gap-2">
              {galleryPhotos.map((photo, index) => (
                <button key={photo.src} type="button" aria-label={`Show ${photo.title}`} onClick={() => setSlide(index)} className={`h-2 rounded-full transition-all ${index === slide ? "w-8 bg-[#d9bd75]" : "w-2 bg-white/40"}`} />
              ))}
            </div>
          </div>
          <div className="order-1 max-w-xl text-white md:order-2">
            <p className="mb-5 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.24em] text-[#d9bd75]"><Sparkles size={16}/>Premium PG accommodation · Madhapur, Hyderabad</p>
            <h1 className="text-5xl font-bold leading-[1.05] md:text-7xl">Feel Like<br/><span className="text-[#d9bd75]">A Home...</span></h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-white/80">Oliva Mens &amp; Colive offers 1, 2 and 3-sharing AC and Non-AC rooms, daily and monthly stays, and breakfast, lunch and dinner for monthly residents.</p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link href="/login" className="flex items-center gap-2 rounded-full bg-[#d9bd75] px-7 py-4 font-bold text-[#173d31]">Create account &amp; join <ArrowRight size={18}/></Link>
              <a href="#rooms" className="rounded-full border border-white/30 px-7 py-4 font-bold">View prices</a>
            </div>
            <div className="mt-12 grid max-w-xl grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl border border-white/15 bg-white/5 p-4"><strong className="block text-2xl text-[#d9bd75]">1, 2 &amp; 3</strong> room sharing</div>
              <div className="rounded-2xl border border-white/15 bg-white/5 p-4"><strong className="block text-2xl text-[#d9bd75]">24/7</strong> lift access</div>
            </div>
          </div>
        </div>
      </section>
      <section id="about" className="mx-auto grid max-w-7xl gap-6 px-5 py-20 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        {features.map(({icon: Icon,title,text}) => (
          <div key={title} className="rounded-3xl border border-[#173d31]/10 bg-white p-8 shadow-sm">
            <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-[#eef2e9] text-[#173d31]"><Icon size={24}/></div>
            <h3 className="text-xl font-bold">{title}</h3><p className="mt-2 text-[#667168]">{text}</p>
          </div>
        ))}
      </section>
      <section className="bg-white py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#a18138]">About the property</p>
            <h2 className="mt-3 text-3xl font-bold">Oliva Mens &amp; Colive</h2>
            <p className="mt-4 leading-7 text-[#667168]">Premium PG accommodation and co-living in Madhapur, Hyderabad. Room availability and accommodation details are confirmed directly with management.</p>
            <div className="mt-6 rounded-2xl bg-[#f7f8f4] p-5">
              <h3 className="font-bold">Accommodation</h3>
              <p className="mt-2 text-sm leading-6 text-[#667168]">1, 2 and 3 sharing only; AC and Non-AC options. There is no 4-sharing category. Male and female residents may stay in the same room as specified by management; discuss rooming preferences and consent before booking.</p>
            </div>
          </div>
          <div className="rounded-3xl bg-[#173d31] p-7 text-white">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#d9bd75]">Complete address</p>
            <address className="mt-4 not-italic leading-7">Plot No. 1232, 100 Feet Road,<br/>Opposite Habeeb Mansion, Ayyappa Society,<br/>Chanda Naik Nagar, Madhapur,<br/>Hyderabad, Telangana 500081, India</address>
            <a className="mt-5 inline-flex items-center gap-2 font-bold text-[#d9bd75] underline" href="https://www.google.com/maps?q=17.452543,78.388798" target="_blank" rel="noreferrer">Open Google Maps <MapPin size={17}/></a>
            <p className="mt-3 text-sm text-white/70">Coordinates: 17.452543, 78.388798</p>
          </div>
        </div>
      </section>
      <section id="gallery" className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#a18138]">Oliva Mens &amp; Colive</p>
          <h2 className="mt-3 text-4xl font-bold">Our PG &amp; rooms</h2>
          <p className="mt-3 text-[#667168]">Photos of the actual building and rooms.</p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {galleryPhotos.map(({src,alt,title,contain})=>(
              <figure key={src} className="overflow-hidden rounded-2xl border border-[#173d31]/10 bg-white shadow-sm">
                <div className="relative aspect-[4/3] overflow-hidden bg-[#f1f3ee]">
                  <Image src={src} alt={alt} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className={`${contain?"object-contain":"object-cover"} transition duration-500 hover:scale-105`} />
                </div>
                <figcaption className="px-4 py-3 font-bold">{title}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
      <section id="rooms" className="bg-[#f7f8f4] py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#a18138]">Room prices</p>
          <h2 className="mt-3 text-4xl font-bold">Monthly rent · per person</h2>
          <div className="mt-8 overflow-x-auto rounded-3xl border border-[#173d31]/10 bg-white">
            <table className="w-full min-w-[520px] text-left">
              <thead className="bg-[#173d31] text-white"><tr><th className="px-6 py-4">Room sharing</th><th className="px-6 py-4">Non-AC</th><th className="px-6 py-4">AC</th></tr></thead>
              <tbody>{monthlyPrices.map(({sharing,nonAc,ac})=><tr key={sharing} className="border-t border-[#e8ebe5]"><th className="px-6 py-5 font-bold">{sharing}</th><td className="px-6 py-5">{nonAc}</td><td className="px-6 py-5">{ac}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-[#667168]">Monthly prices are per person, not per room. Only 1, 2 and 3 sharing rooms are available.</p>
          <div className="mt-10 rounded-3xl bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-sm font-bold uppercase tracking-[0.18em] text-[#a18138]">Daily stay</p><h3 className="mt-2 text-2xl font-bold">₹500 per person per day</h3></div>
              <p className="text-sm text-[#667168]">Flat rate for any sharing category</p>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{dailyPrices.map(({duration,price})=><div key={duration} className="flex justify-between rounded-xl bg-[#f7f8f4] px-4 py-3"><span>{duration}</span><strong>{price}</strong></div>)}</div>
            <p className="mt-4 text-sm text-[#667168]">Daily-stay AC/Non-AC pricing and meal inclusion have not been confirmed. Please ask management.</p>
          </div>
        </div>
      </section>
      <section id="facilities" className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#a18138]">Facilities &amp; amenities</p>
          <h2 className="mt-3 text-4xl font-bold">Comforts for everyday living</h2>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{facilities.map(item=><div key={item} className="rounded-2xl border border-[#173d31]/10 bg-[#f7f8f4] px-5 py-4 font-medium">{item}</div>)}</div>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div id="food" className="rounded-3xl bg-[#173d31] p-7 text-white">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#d9bd75]">Food &amp; dining</p>
              <h3 className="mt-3 text-2xl font-bold">Breakfast, lunch &amp; dinner</h3>
              <p className="mt-3 leading-7 text-white/80">Monthly residents receive meals included in monthly rent. Vegetarian and non-vegetarian food are available. Contact management for meal timings, menu and daily-stay meal arrangements.</p>
            </div>
            <div className="rounded-3xl bg-[#f7f8f4] p-7">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#a18138]">Building access</p>
              <h3 className="mt-3 text-2xl font-bold">Shared spaces</h3>
              <p className="mt-3 leading-7 text-[#667168]">24/7 lift access, free balcony and terrace access, and a clothes-drying area. Laundry is self-service using the washing machine, with no additional laundry charge. Contact management for the housekeeping schedule.</p>
            </div>
          </div>
        </div>
      </section>
      <section id="booking" className="bg-[#f7f8f4] py-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 md:grid-cols-2 lg:px-8">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#a18138]">Booking &amp; payments</p>
            <h2 className="mt-3 text-3xl font-bold">Confirm amounts with management</h2>
            <div className="mt-6 space-y-3">
              <p className="rounded-xl bg-white p-4"><strong>Advance:</strong> ₹3,000–₹5,000</p>
              <p className="rounded-xl bg-white p-4"><strong>Payment contact:</strong> <a className="text-[#173d31] underline" href="tel:+917799478510">7799478510</a></p>
            </div>
            <p className="mt-4 text-sm leading-6 text-[#667168]">Exact advance amounts depend on the booking. Residents can initiate monthly rent payments from their dashboard; management verifies and records each payment.</p>
          </div>
          <div className="rounded-3xl bg-white p-7">
            <h3 className="text-2xl font-bold">Other stay details</h3>
            <ul className="mt-4 space-y-3 text-[#667168]">
              <li><strong className="text-[#17231d]">Electricity:</strong> Residents pay/recharge through the Bill Buddy app.</li>
              <li><strong className="text-[#17231d]">Room allocation:</strong> Requested room numbers, beds and availability must be confirmed with management.</li>
            </ul>
          </div>
        </div>
      </section>
      <section id="resident-services" className="bg-white py-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 lg:px-8">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#a18138]">Resident services</p>
            <h2 className="mt-3 text-3xl font-bold">Support during your stay</h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">{residentServices.map(item=><li key={item} className="rounded-xl bg-[#f7f8f4] p-4">{item}</li>)}</ul>
            <p className="mt-4 text-sm text-[#667168]">Some portal functions are still being connected. Contact management for assistance with services not available online.</p>
          </div>
        </div>
      </section>
      <footer id="contact" className="bg-[#172f26] py-12 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 md:grid-cols-2 lg:px-8">
          <div><p className="text-2xl font-bold">OLIVA MENS &amp; COLIVE</p><p className="mt-3 text-[#d9bd75]">Feel Like a Home...</p><p className="mt-4 max-w-md text-white/70">Premium PG accommodation and co-living in Madhapur, Hyderabad.</p></div>
          <div className="space-y-3 text-sm text-white/80">
            <p className="flex gap-3"><MapPin size={18}/>Plot No. 1232, 100 Feet Road, Opposite Habeeb Mansion, Ayyappa Society, Chanda Naik Nagar, Madhapur, Hyderabad, Telangana 500081</p>
            <p className="flex gap-3"><Phone size={18}/>Primary: <a href="tel:+917799478510" className="underline">7799478510</a></p>
            <p className="flex gap-3"><Phone size={18}/>Secondary: <a href="tel:+917799304785" className="underline">7799304785</a></p>
            <p>Payment contact: 7799478510 · PIN code: 500081</p>
            <a className="inline-flex items-center gap-2 font-bold text-[#d9bd75] underline" href="https://www.google.com/maps?q=17.452543,78.388798" target="_blank" rel="noreferrer">Google Maps · 17.452543, 78.388798 <MapPin size={16}/></a>
          </div>
        </div>
      </footer>
    </main>
  );
}
