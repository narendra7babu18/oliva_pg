import Image from "next/image";

export default function AccountBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <div className="pg-photo-drift pg-photo-scroll absolute -left-[10%] top-[8%] h-[44vh] w-[48vw] -rotate-6 overflow-hidden rounded-[2rem] opacity-20">
        <Image src="/images/oliva-pg/building/exterior.png" alt="" fill sizes="48vw" className="object-cover" />
      </div>
      <div className="pg-photo-drift pg-photo-scroll absolute -right-[10%] top-[36%] h-[42vh] w-[46vw] rotate-6 overflow-hidden rounded-[2rem] opacity-20">
        <Image src="/images/oliva-pg/bedrooms/twin-sharing-room.png" alt="" fill sizes="46vw" className="object-cover" />
      </div>
      <div className="absolute inset-0 bg-[#f4f6f1]/55" />
    </div>
  );
}
