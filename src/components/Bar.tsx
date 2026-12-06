function Bar({ percent, class1, class2 }: { percent: number, class1: string, class2?: string }) {
  return (
    <div className="relative h-6 border-2 border-r-0 border-black bg-white">
      <div
        className={`h-full transition-[width,background-color] ease-linear duration-100 ${percent > 80 ? (class2 ?? class1) : class1}`}
        style={{ width: `${percent}%` }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to right, transparent 0, transparent calc(10% - 2px), black calc(10% - 2px), black 10%)",
        }}
      />
    </div>
  )
}

export default Bar