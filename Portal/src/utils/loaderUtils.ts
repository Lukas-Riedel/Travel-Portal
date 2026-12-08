import axios from "axios"
import { data } from "react-router"

export const loadEntity = async <T>(queryFn: () => Promise<T>): Promise<T> => {
    try {
        return await queryFn()
    }
    catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 404) {
            throw data(null, { status: 404 })
        }

        throw error
    }
}

export const loadOptional = async <T>(queryFn: () => Promise<T>): Promise<T | null> => {
    try {
        return await queryFn()
    }
    catch {
        return null
    }
}
