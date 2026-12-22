import type { LearningTrack } from '../types'

/**
 * Curated Docker track.
 *
 * Every quest is hand-written and checked against the official Docker documentation.
 * Content is never generated at runtime: a learning path that teaches wrong steps
 * loses trust faster than it gains users.
 *
 * Each quest is 5-15 minutes and ends with something visible in the terminal.
 */
export const dockerTrack: LearningTrack = {
  id: 'docker',
  name: 'Docker',
  aim: {
    ka: '7 დღეში ააწყო და გაუშვა საკუთარი კონტეინერი',
    en: 'Build and run my own container in 7 days',
  },
  quests: [
    {
      id: 'docker-01',
      title: {
        ka: 'შეამოწმე, რომ Docker დაყენებულია',
        en: 'Check that Docker is installed',
      },
      minutes: 5,
      xp: 10,
    },
    {
      id: 'docker-02',
      title: {
        ka: 'გაუშვი პირველი კონტეინერი (hello-world)',
        en: 'Run your first container (hello-world)',
      },
      minutes: 5,
      xp: 10,
    },
    {
      id: 'docker-03',
      title: {
        ka: 'ნახე გაშვებული და გაჩერებული კონტეინერები',
        en: 'List running and stopped containers',
      },
      minutes: 5,
      xp: 10,
    },
    {
      id: 'docker-04',
      title: {
        ka: 'გაუშვი nginx და გახსენი localhost:8080',
        en: 'Run nginx and open localhost:8080',
      },
      minutes: 10,
      xp: 10,
    },
    {
      id: 'docker-05',
      title: {
        ka: 'შედი კონტეინერში შიგნიდან (docker exec)',
        en: 'Get a shell inside a container (docker exec)',
      },
      minutes: 10,
      xp: 10,
    },
    {
      id: 'docker-06',
      title: {
        ka: 'წაიკითხე კონტეინერის ლოგები',
        en: 'Read a container log',
      },
      minutes: 5,
      xp: 10,
    },
    {
      id: 'docker-07',
      title: {
        ka: 'გააჩერე და წაშალე კონტეინერი',
        en: 'Stop and remove a container',
      },
      minutes: 5,
      xp: 10,
    },
    {
      id: 'docker-08',
      title: {
        ka: 'გაუშვი კონტეინერი ფონურად (-d) და სახელით',
        en: 'Run a container in the background (-d) with a name',
      },
      minutes: 5,
      xp: 10,
    },
    {
      id: 'docker-09',
      title: {
        ka: 'ნახე ლოკალური იმიჯების სია და ზომები',
        en: 'List local images and their sizes',
      },
      minutes: 5,
      xp: 10,
    },
    {
      id: 'docker-10',
      title: {
        ka: 'ჩამოწერე იმიჯი რეგისტრიდან (docker pull)',
        en: 'Pull an image from a registry (docker pull)',
      },
      minutes: 5,
      xp: 10,
    },
    {
      id: 'docker-11',
      title: {
        ka: 'დაწერე პირველი Dockerfile (FROM + COPY)',
        en: 'Write your first Dockerfile (FROM + COPY)',
      },
      minutes: 15,
      xp: 20,
    },
    {
      id: 'docker-12',
      title: {
        ka: 'ააწყვე იმიჯი docker build-ით',
        en: 'Build an image with docker build',
      },
      minutes: 10,
      xp: 20,
    },
    {
      id: 'docker-13',
      title: {
        ka: 'გაუშვი შენი იმიჯი და ნახე შედეგი',
        en: 'Run your own image and see the result',
      },
      minutes: 10,
      xp: 20,
    },
    {
      id: 'docker-14',
      title: {
        ka: 'გაუშვი პროცესი კონტეინერში (CMD vs ENTRYPOINT)',
        en: 'Run a process in the container (CMD vs ENTRYPOINT)',
      },
      minutes: 15,
      xp: 20,
    },
    {
      id: 'docker-15',
      title: {
        ka: 'გახსენი პორტი -p-ით და შეამოწმე გარედან',
        en: 'Expose a port with -p and test it from outside',
      },
      minutes: 10,
      xp: 20,
    },
    {
      id: 'docker-16',
      title: {
        ka: 'გადაიტანე ფაილი კონტეინერსა და ჰოსტს შორის (docker cp)',
        en: 'Copy a file between host and container (docker cp)',
      },
      minutes: 10,
      xp: 20,
    },
    {
      id: 'docker-17',
      title: {
        ka: 'გაიგე, რატომ იკარგება მონაცემები კონტეინერის წაშლისას',
        en: 'See why data is lost when a container is removed',
      },
      minutes: 10,
      xp: 20,
    },
    {
      id: 'docker-18',
      title: {
        ka: 'შექმენი named volume და შეინახე მონაცემი',
        en: 'Create a named volume and persist data',
      },
      minutes: 15,
      xp: 20,
    },
    {
      id: 'docker-19',
      title: {
        ka: 'დაამატე ENV ცვლადი Dockerfile-ში',
        en: 'Add an ENV variable in the Dockerfile',
      },
      minutes: 10,
      xp: 20,
    },
    {
      id: 'docker-20',
      title: {
        ka: 'გამოიყენე multi-stage build პატარა იმიჯისთვის',
        en: 'Use a multi-stage build for a smaller image',
      },
      minutes: 15,
      xp: 30,
    },
    {
      id: 'docker-21',
      title: {
        ka: 'გაუშვი კონტეინერი non-root მომხმარებლად (USER)',
        en: 'Run a container as a non-root user (USER)',
      },
      minutes: 15,
      xp: 30,
    },
    {
      id: 'docker-22',
      title: {
        ka: 'დაწერე docker-compose.yml ორი სერვისისთვის',
        en: 'Write a docker-compose.yml with two services',
      },
      minutes: 15,
      xp: 30,
    },
    {
      id: 'docker-23',
      title: {
        ka: 'გაუშვი ორივე სერვისი ერთად (docker compose up)',
        en: 'Run both services together (docker compose up)',
      },
      minutes: 10,
      xp: 30,
    },
    {
      id: 'docker-24',
      title: {
        ka: 'შეამოწმე, რომ სერვისები ერთმანეთს ხედავენ სახელით',
        en: 'Prove that the services can reach each other by name',
      },
      minutes: 10,
      xp: 30,
    },
  ],
}

/** All available tracks. A new topic is only new data, never new engine code. */
export const learningTracks: LearningTrack[] = [dockerTrack]

export const DEFAULT_TRACK_ID = dockerTrack.id

export function getTrack(trackId: string): LearningTrack {
  return learningTracks.find((track) => track.id === trackId) ?? dockerTrack
}
