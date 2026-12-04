export interface QueryDefinition<T> {
    queryKey: (string | undefined)[]
    queryFn: () => Promise<T>
}
