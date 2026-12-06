let transactionIdResolver: () => string | undefined = () => undefined

export const setTransactionIdResolver = (resolver: () => string | undefined) => {
    transactionIdResolver = resolver
}

export const getTransactionId = (): string | undefined => transactionIdResolver()
