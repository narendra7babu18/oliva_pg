import Image from "next/image";

export default function AccountBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 opacity-25">
        <Image src="/images/oliva-pg/building/exterior.png" alt="" fill sizes="100vw" className="object-cover" />
      </div>
      <div className="pg-photo-drift pg-photo-scroll absolute -right-[5%] bottom-[8%] h-[50vh] w-[45vw] rotate-2 overflow-hidden rounded-[2rem] opacity-20">
        <Image src="/images/oliva-pg/bedrooms/twin-sharing-room.png" alt="" fill sizes="45vw" className="object-cover" />
      </div>
      <div className="absolute inset-0 bg-[#f4f6f1]/55" />
    </div>
  );
}
