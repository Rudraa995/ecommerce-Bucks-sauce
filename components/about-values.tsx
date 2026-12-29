import { ChooseWeapon } from "@/components/choose-weapon";

export function AboutValues() {
  return (
    <div className="relative flex flex-col items-center bg-[#100B07] pt-14 lg:pt-24">
      <div className="flex w-full justify-center pb-8 lg:pb-20">
        <img
          src="/images/about/cross.png"
          alt=""
          aria-hidden="true"
          width={700}
          height={306}
          draggable={false}
          loading="lazy"
          className="pointer-events-none h-auto w-[104px] select-none opacity-20 sm:w-[120px] lg:w-[136px]"
        />
      </div>
      <ChooseWeapon />
    </div>
  );
}
