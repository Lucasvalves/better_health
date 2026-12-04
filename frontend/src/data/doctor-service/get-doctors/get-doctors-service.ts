import { getDoctorByIDServiceResponse } from '@/domain/models/doctor'
import {
  HttpMethod,
  IHttpClient
} from '@/infrastructure/contratcs/http-contratcs'

export type GetDoctorsServiceContract = {
  exec: (token: string) => Promise<getDoctorByIDServiceResponse[]>
}

export class GetDoctorsService implements GetDoctorsServiceContract {
  constructor(private readonly HttpClient: IHttpClient) {}

  static create(HttpClient: IHttpClient): GetDoctorsService {
    return new GetDoctorsService(HttpClient)
  }

  async exec(token: string): Promise<getDoctorByIDServiceResponse[]> {
    return this.HttpClient.sendRequest<getDoctorByIDServiceResponse[]>({
      endpoint: '/doctors',
      method: HttpMethod.GET,
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
  }
}
