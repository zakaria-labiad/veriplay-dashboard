import { cn } from "@/utils/cn";


export default function Title({ title, titleClassName }: { title: string; titleClassName?: string }) {
    return (
        <>
            <h1 className={cn("text-2xl font-semibold text-neutral-900", titleClassName)}>{title}</h1>
        </>
    )
}

Title.displayName = "Title";
