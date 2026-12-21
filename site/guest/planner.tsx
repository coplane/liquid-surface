let selected: string[] = []
let message = 'Pick issues for the next sprint.'

function toggle(id: string, checked: boolean) {
  if (checked) selected = [...selected, id]
  else selected = selected.filter((item) => item !== id)
  message = ''
}

async function save() {
  message = await actions.plan({ ids: selected })
}

function render() {
  const issues = input.issues.filter(({ id }) => selected.includes(id))
  const points = issues.reduce((n, issue) => n + issue.points, 0)

  return (
    <Stack>
      <Heading>Plan a sprint</Heading>
      <Text>{points} of 8 points allocated</Text>
      {input.issues.map((issue) => (
        <Check
          key={issue.id}
          label={issue.title}
          detail={issue.points + ' pts'}
          checked={selected.includes(issue.id)}
          onChange={(checked) => toggle(issue.id, checked)}
        />
      ))}
      <Button disabled={!points || points > 8} onClick={save}>
        Save plan
      </Button>
      <Text>{points > 8 ? 'Over capacity' : message}</Text>
    </Stack>
  )
}
