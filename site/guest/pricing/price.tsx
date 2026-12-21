let seats = input.seats

function price(n: number) {
  const base = Math.min(n, 5)
  const extra = n - base
  return base * 12 + extra * 8
}

function render() {
  return (
    <Stack>
      <Stepper
        label="Team seats"
        value={seats}
        onChange={(n) => {
          seats = n
        }}
      />
      <Meter value={seats} max={12} />
      <Metric label="Monthly total" value={'$' + price(seats)} />
    </Stack>
  )
}
