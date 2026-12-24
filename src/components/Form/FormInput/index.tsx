import * as React from "react"
import { Eye, EyeOff } from "lucide-react"
import { Input as ShadcnInput } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/label"

export interface FormInputProps extends React.ComponentProps<"input"> {
  accent?: string

  borderColor?: string
  label?: string
  error?: string

  labelColor?: string
}

const FormInput = React.forwardRef<HTMLInputElement, FormInputProps>(
  ({ className, label, error, id, style, type, ...props }, ref) => {
    const generatedId = React.useId()
    const inputId = id ?? generatedId
    const [showPassword, setShowPassword] = React.useState(false)
    const isPassword = type === "password"
    const inputType = isPassword ? (showPassword ? "text" : "password") : type

    return (
      <div className="flex flex-col gap-2">
        {label && (
          <Label
            htmlFor={inputId}
            className="font-sans text-[10px] font-bold tracking-[0.30em] uppercase md:text-[11px] text-wedding-text-secondary"
          >
            {label}
          </Label>
        )}
        <div className="relative">
          <ShadcnInput
            {...props}
            type={inputType}
            id={inputId}
            ref={ref}
            data-slot="wedding-input"
            aria-invalid={!!error}
            className={cn(
              "h-auto w-full bg-transparent p-3 text-xs font-medium shadow-none ring-0 transition-all duration-300 outline-none placeholder:opacity-40 border-wedding-border text-wedding-text-primary focus-visible:border-wedding-accent focus-visible:ring-3 focus-visible:ring-wedding-accent/50 md:text-base",
              isPassword && "pr-10",
              error &&
                "border-red-500! ring-3! ring-red-500/20! dark:border-red-500! dark:ring-red-500/20! focus-visible:border-red-500! focus-visible:ring-red-500/20! dark:focus-visible:border-red-500! dark:focus-visible:ring-red-500/20! aria-invalid:border-red-500! aria-invalid:ring-red-500/20! dark:aria-invalid:border-red-500! dark:aria-invalid:ring-red-500/20!",
              className
            )}
            style={style}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? "Sembunyikan password" : "Lihat password"
              }
              className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3 text-wedding-text-secondary transition-colors hover:text-wedding-text-primary"
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          )}
        </div>
        {error && (
          <span className="font-sans text-xs text-red-500">{error}</span>
        )}
      </div>
    )
  }
)
FormInput.displayName = "FormInput"

export { FormInput }
