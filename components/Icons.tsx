import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { className?: string };

function Icon({ className, children, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export function SparkIcon({ className, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...props}
    >
      <path d="M12 1.6c.34 3.6 1.2 6.2 2.62 7.78C16.04 10.76 18.6 11.64 22 12c-3.4.36-5.96 1.24-7.38 2.62C13.2 16.2 12.34 18.8 12 22.4c-.34-3.6-1.2-6.2-2.62-7.78C7.96 13.24 5.4 12.36 2 12c3.4-.36 5.96-1.24 7.38-2.62C10.8 7.8 11.66 5.2 12 1.6Z" />
      <circle cx="19.2" cy="4.8" r="1.15" opacity=".75" />
      <circle cx="4.9" cy="18.8" r=".9" opacity=".55" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4.5 12h15" />
      <path d="m13.5 6 6 6-6 6" />
    </Icon>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M19.5 12h-15" />
      <path d="m10.5 6-6 6 6 6" />
    </Icon>
  );
}

export function ReplayIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <path d="M3.5 4.2v5h5" />
    </Icon>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" />
      <path d="M12 14.5v2.3" />
    </Icon>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3 5 5.8v5.6c0 4.3 2.9 7.8 7 9.6 4.1-1.8 7-5.3 7-9.6V5.8L12 3Z" />
      <path d="m9 12 2.1 2.1L15 10.2" />
    </Icon>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </Icon>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.6V12l2.9 1.9" />
    </Icon>
  );
}

export function VolumeOnIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 9.5h3.4L12 5.6v12.8l-4.6-3.9H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" />
      <path d="M15.4 9.2a4 4 0 0 1 0 5.6" />
      <path d="M18 6.6a7.6 7.6 0 0 1 0 10.8" />
    </Icon>
  );
}

export function VolumeOffIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 9.5h3.4L12 5.6v12.8l-4.6-3.9H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" />
      <path d="m15.6 9.6 4.8 4.8" />
      <path d="m20.4 9.6-4.8 4.8" />
    </Icon>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2.2" />
      <path d="M15.5 8.5V6.7a2.2 2.2 0 0 0-2.2-2.2H6.7a2.2 2.2 0 0 0-2.2 2.2v6.6a2.2 2.2 0 0 0 2.2 2.2h1.8" />
    </Icon>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m5 12.5 4.4 4.4L19.2 7" />
    </Icon>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 4v11" />
      <path d="m7.6 10.8 4.4 4.4 4.4-4.4" />
      <path d="M5 19.5h14" />
    </Icon>
  );
}

export function ExternalIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M13.5 5H19v5.5" />
      <path d="M19 5 11 13" />
      <path d="M10 6.5H7.2A2.2 2.2 0 0 0 5 8.7v8.1A2.2 2.2 0 0 0 7.2 19h8.1a2.2 2.2 0 0 0 2.2-2.2V14" />
    </Icon>
  );
}

export function HeartIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 20s-7.5-4.4-7.5-9.6A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.8C19.5 15.6 12 20 12 20Z" />
    </Icon>
  );
}
