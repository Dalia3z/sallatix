import Image from "next/image";

export function Logo({
  className = "h-8 w-auto",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/sallatix-logo.png"
      alt="Sallatix"
      width={790}
      height={316}
      className={className}
      priority={priority}
    />
  );
}
