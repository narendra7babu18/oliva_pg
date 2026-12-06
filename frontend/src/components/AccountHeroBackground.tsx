import Image from "next/image";

export default function AccountHeroBackground() {
  return (
    <div aria-hidden="true" className="absolute inset-0 z-0 overflow-hidden rounded-[inherit]">
      <Image
        src="/images/oliva-pg/building/exterior.png"
        alt=""
        fill
        sizes="100vw"
        className="object-cover object-center opacity-80"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#173d31]/80 via-[#173d31]/55 to-[#173d31]/75" />
    </div>
  );
}
