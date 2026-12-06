export interface UseQueryResult<T> {
    response: T | null
    revalidateResponse: <V>(response: V) => V
}
