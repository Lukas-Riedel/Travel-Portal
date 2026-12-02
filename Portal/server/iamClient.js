import axios from "axios"

export const getIamResponseWithCredentials = async (username, password) =>
    iamClient.post("token", {
        username,
        password,
    }).then(extractData)

export const getIamResponseWithRefresh = async (refreshToken) =>
    iamClient.post("token", {
        refreshToken,
    }).then(extractData)

export const getUserRoles = async (userId, accessToken) =>
    iamClient.get(`users/${encodeURIComponent(userId)}/roles`, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    }).then(extractData)

const extractData = (response) => response.data

const getBaseUrl = () => {
    if (process.env.IAM_HOST && process.env.IAM_PORT) {
        return `http://${process.env.IAM_HOST}:${process.env.IAM_PORT}`
    }
    return process.env.INTERNAL_IAM_BASE_URL || process.env.VITE_IAM_BASE_URL
}

const iamClient = axios.create({
    baseURL: getBaseUrl(),
    headers: {
        "Content-Type": "application/json",
        "Request-Origin": process.env.VITE_APP_NAME,
    },
})
