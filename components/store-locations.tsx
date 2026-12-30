type StoreLocation = {
  name: string;
  address: [street: string, cityStateZip: string];
};

const LOCATIONS: StoreLocation[] = [
  {
    name: "Shady Brook Farm",
    address: ["931 Stony Hill Rd", "Yardley, PA 19067"],
  },
  {
    name: "Colonial Farms",
    address: ["1108 Taylorsville Road", "Washington Crossing, PA 18977"],
  },
  {
    name: "Deon's Beverage",
    address: ["540 S Oxford Valley Rd", "Fairless Hills, PA 19030"],
  },
  {
    name: "Solly's Farm",
    address: ["707 Almshouse Rd", "Warminster, PA 18974"],
  },
  {
    name: "Spring Creek Farm",
    address: ["6262 Meetinghouse Rd", "New Hope, PA 18938"],
  },
  {
    name: "Newtown Hardware",
    address: ["108 S State St", "Newtown, PA 18940"],
  },
  {
    name: "Suzie's Hot Shoppe",
    address: ["110 S Main St # B", "New Hope, PA 18938"],
  },
  {
    name: "Fairless Hills Produce Center",
    address: ["636 Lincoln Hwy #18", "Fairless Hills, PA 19030"],
  },
  {
    name: "Chops & Steaks",
    address: ["1463 Finnegan Lane", "North Brunswick, NJ 08902"],
  },
  {
    name: "Organnons",
    address: ["591 Durham Rd", "Newtown, PA 18940"],
  },
  {
    name: "Beaver Brook Ranch",
    address: ["341 Johnsonburg Rd", "Blairstown, NJ 07825"],
  },
  {
    name: "Apple Ridge Farm",
    address: ["1198 Pennell Rd", "Saylorsburg, PA 18353"],
  },
  {
    name: "Willow Grove Beer Store",
    address: ["434 York Rd", "Willow Grove, PA 19090"],
  },
];

function directionsHref(location: StoreLocation) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    location.address.join(", "),
  )}`;
}

/**
 * Stockist list below the gallery: one dashed-bordered row per store with
 * the name on the left and address + distressed Directions arrow on the
 * right, collapsing to a simple stack on small screens.
 */
export function StoreLocations() {
  return (
    <section
      aria-label="Store locations"
      className="mt-16 px-5 text-[#F5E4C7] lg:mt-20 lg:px-10"
    >
      <ol className="store-col-8 mx-auto lg:flex lg:flex-col lg:gap-[1.875rem] lg:border-t lg:border-dashed lg:border-[#F5E4C7]/30 lg:pt-6">
        {LOCATIONS.map((location) => (
          <li
            key={location.name}
            className="grid min-h-24 grid-cols-1 gap-4 border-b border-dashed border-[#F5E4C7]/30 py-6 lg:min-h-[4.5rem] lg:grid-cols-2 lg:gap-0 lg:py-0"
          >
            <h2 className="store-serif text-[28px] uppercase leading-[1.1] tracking-[-0.02em] lg:text-[clamp(1.7778rem,2.7778vw,3.3333rem)] lg:leading-9">
              {location.name}
            </h2>

            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-0">
              <address className="text-base not-italic leading-[1.25] lg:text-lg lg:leading-6 lg:tracking-[-0.02em]">
                <span className="block">{location.address[0]}</span>
                <span className="block">{location.address[1]}</span>
              </address>

              <a
                href={directionsHref(location)}
                target="_blank"
                rel="noreferrer"
                aria-label={`Directions to ${location.name} (opens in a new tab)`}
                className="group inline-flex w-fit items-center gap-3 text-[14px] font-medium uppercase leading-[1.5] tracking-normal transition-colors duration-200 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7] motion-reduce:transition-none lg:pt-1 lg:text-[13px] lg:leading-[13px]"
              >
                <span className="inline-flex transition-transform duration-300 group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0">
                  <img
                    src="/images/store/directions-arrow.svg"
                    alt=""
                    width={23}
                    height={15}
                    aria-hidden="true"
                    draggable={false}
                    className="block h-[15px] w-[23px]"
                  />
                </span>
                Directions
              </a>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
