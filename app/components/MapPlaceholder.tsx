import { TbMapPin } from "react-icons/tb";

interface MapPlaceholderProps {
  isHidden?: boolean;
}

/** Covers its (positioned) parent until there is a map to look at. */
const MapPlaceholder: React.FC<MapPlaceholderProps> = ({
  isHidden = false,
}) => {
  return (
    <div
      data-testid="map-placeholder"
      aria-hidden="true"
      className={`
        absolute
        inset-0
        z-1
        flex
        items-center
        justify-center
        pointer-events-none
        text-neutral-400
        transition-opacity
        duration-500
        ${isHidden ? "bg-neutral-200 opacity-0" : "shimmer"}
      `}
    >
      <TbMapPin size={40} />
    </div>
  );
};

export default MapPlaceholder;
