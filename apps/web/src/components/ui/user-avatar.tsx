import { CSSProperties, useState } from 'react'

interface UserAvatarProps {
  name?: string | null
  image?: string | null
  className?: string
  style?: CSSProperties
  title?: string
}

function getInitials(name?: string | null) {
  return name?.split(' ').map((part) => part[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || '?'
}

export default function UserAvatar({ name, image, className = '', style, title }: UserAvatarProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const showImage = Boolean(image && !imageFailed)

  return (
    <div
      className={`relative overflow-hidden rounded-full flex items-center justify-center shrink-0 ${className}`}
      style={style}
      title={title || name || undefined}
    >
      {showImage ? (
        <img
          src={image || undefined}
          alt={name ? `Foto de ${name}` : 'Foto de perfil'}
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  )
}
