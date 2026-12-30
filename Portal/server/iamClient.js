import axios from "axios"

import { getRequestContext } from "./requestContext.js"

export const getIamResponseWithCredentials = async (username, password) =>
    iamClient.post("token", {
        username,
        password,
    }).then(extractData)

export const getIamResponseWithRefresh = async (refreshToken) =>
    iamClient.post("token", {
        refreshToken,
    }).then(extractData)

export const getIamResponseWithClientCredentials = async (clientId, clientSecret) =>
    iamClient.post("token", {
        clientId,
        clientSecret,
    }).then(extractData)

export const listUsersWithRole = async (role, accessToken) =>
    iamClient.get("users", {
        params: {
            role,
        },
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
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
    return process.env.INTERNAL_IAM_BASE_URL || process.env.IAM_BASE_URL
}

const iamClient = axios.create({
    baseURL: getBaseUrl(),
    headers: {
        "Content-Type": "application/json",
        "Request-Origin": process.env.APP_NAME,
    },
})

iamClient.interceptors.request.use(config => {
    const transactionId = getRequestContext()?.transactionId
    if (transactionId) {
        config.headers.set("Transaction-Id", transactionId)
    }

    return config
})
