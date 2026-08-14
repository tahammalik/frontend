export default function LoadingSpinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-6 w-6 border-2',
    lg: 'h-8 w-8 border-[3px]',
    xl: 'h-12 w-12 border-[3px]',
  }
  return (
    <div
      className={`inline-block animate-spin rounded-full border-primary-600 border-t-transparent ${sizes[size]} ${className}`}
    />
  )
}
